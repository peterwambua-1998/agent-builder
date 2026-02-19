import { Inject, Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { v4 as uuidv4 } from "uuid";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { createAgent } from "langchain";
import { SystemMessage, HumanMessage, BaseMessage } from "@langchain/core/messages";
import { StateGraph, START, END, Annotation } from "@langchain/langgraph";
import { ChatGroq } from "@langchain/groq";
import { ProviderClassMap } from "./langchainProvider";
import { TicketPromptService } from "./ticket-prompt.service";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { POSTGRES_POOL } from "../postgresPool";
import z from "zod";


@Injectable()
export class TicketAgentService implements OnModuleDestroy {
  private readonly logger = new Logger(TicketAgentService.name);

  // 🔹 Track active MCP clients for cleanup
  private readonly activeClients = new Set<MultiServerMCPClient>();


  constructor(
    private readonly ticketPromptService: TicketPromptService,
    private readonly config: ConfigService,
    @Inject(POSTGRES_POOL)
    private readonly checkpointer: PostgresSaver,
    @Inject("INTEGRATIONS_SERVICE")
    private readonly integrationsService: ClientProxy,
  ) { }

  // ===================================================== 
  // 🔹 INITIALIZATION (NO CACHING)
  // ===================================================== 
  private async initAgent(
    userId: string,
    projectId: string,
    analyze?: boolean
  ) {
    this.logger.log(`Initializing agent for user=${userId}, project=${projectId}`);

    const ticketPrompt = await this.ticketPromptService.findByProject(projectId);
    if (!ticketPrompt) {
      throw new Error(`No ticket prompt found for project ${projectId}`);
    }

    // ✅ Use user_id from ticketPrompt
    const promptUserId = ticketPrompt.user_id || userId;
    const { modelName, temperature = 0.7, maxTokens, knowledgeBaseIds } = ticketPrompt;

    this.logger.log(`Using user_id from prompt: ${promptUserId}`);

    // 🔹 Create isolated MCP client
    const client = new MultiServerMCPClient({
      ticket: {
        transport: "http",
        url: "http://localhost:3000/mcp",
      },
    });

    // Track client for cleanup
    this.activeClients.add(client);

    const tools = await client.getTools("ticket");

    const AnalyzeRecommendResponseOutput = z.object({
      recommendation: z.string(),
      analysis: z.string()
    })

    // 🔹 Create model instance
    const model = await this.getMyModel(
      promptUserId,
      modelName,
      temperature,
      maxTokens
    );
    const systemPrompt = `
   Always Use the provided knowledge base, knowledgeBaseIds: (${knowledgeBaseIds})
  to retrieve and include relevant information 
   when analyzing the ticket or when the user requests more details.`;

    // 🔹 Create agent
    const agent = analyze ? await createAgent({
      model,
      tools,
      systemPrompt,
      responseFormat: AnalyzeRecommendResponseOutput,
    }) : await createAgent({
      model,
      tools,
      systemPrompt
    });

    // 🔹 Create graph
    const graph = await this.createLangGraph(model, agent);

    this.logger.log(`Agent initialized successfully`);

    return { client, tools, agent, graph, promptUserId, knowledgeBaseIds };
  }

  // ===================================================== 
  // 🔹 MODEL RESOLUTION
  // ===================================================== 
  async getMyModel(
    userId: string,
    modelName?: string,
    temperature: number = 0.7,
    maxTokens?: number
  ) {
    /*
    return new ChatGroq({
      model: "llama-3.3-70b-versatile",
      temperature: 0,
      maxTokens: undefined,
      maxRetries: 2,
      apiKey: process.env.COHERE_API_KEY
    }) */


    try {
      const modelData = await firstValueFrom(
        this.integrationsService.send("get.user.llm", {
          userId,
          modelType: "chatting",
          modelName,
        })
      );

      type UserModelData = {
        args?: Record<string, any>;
        config?: {
          classRef?: string;
          argMap?: Record<string, string>;
          [key: string]: any;
        };
        [key: string]: any;
      };

      const { args = {}, config = {} } = modelData as UserModelData;

      if (!config?.classRef) {
        throw new Error("No provider class reference found");
      }

      const ProviderClass = ProviderClassMap[config.classRef];
      if (!ProviderClass) {
        throw new Error(`Unsupported provider class: ${config.classRef}`);
      }

      const constructorArgs: Record<string, any> = {};
      const argMap = config.argMap ?? {};

      for (const [sourceKey, targetKey] of Object.entries(argMap)) {
        if (args[sourceKey] !== undefined && args[sourceKey] !== null) {
          constructorArgs[sourceKey] = args[sourceKey];
        }
      }

      if (temperature !== undefined && "temperature" in constructorArgs) {
        constructorArgs.temperature = temperature;
      }
      if (maxTokens !== undefined && "maxTokens" in constructorArgs) {
        constructorArgs.maxTokens = maxTokens;
      }

      this.logger.log(`Instantiating ${config.classRef} with args:`, constructorArgs);
      return new ProviderClass(constructorArgs);
    } catch (error: any) {
      throw new Error(`Failed to get model: ${error.message}`);
    }
  }

  // ===================================================== 
  // 🔹 LANGGRAPH (ACCEPTS AGENT AS PARAMETER)
  // ===================================================== 
  private async createLangGraph(model: any, agent: any) {
    const GraphState = Annotation.Root({
      messages: Annotation<BaseMessage[]>({
        reducer: (x, y) => x.concat(y),
        default: () => [],
      }),
      summary: Annotation<string>({
        reducer: (x, y) => y ?? x,
        default: () => "",
      }),
    });

    type GraphStateType = typeof GraphState.State;


    const callModel = async (state: GraphStateType) => {
      let { messages, summary } = state;
      if (summary) {
        messages = [
          new SystemMessage({
            id: uuidv4(),
            content: `Summary of previous conversation:\n${summary}`,
          }),
          ...messages,
        ];
      }
      const response = await agent.invoke({ messages });
      return { messages: response.messages };
    };

    const shouldContinue = (state: GraphStateType) => {
      const messages = state.messages as BaseMessage[];
      return messages.length > 50 ? "summarize" : END;
    };

    const summarize = async (state: GraphStateType) => {
      const messages = state.messages as BaseMessage[];
      const response = await model.invoke([
        ...messages,
        new HumanMessage("Summarize the conversation above"),
      ]);
      return { summary: response.content, messages: [] };
    };

    const workflow = new StateGraph(GraphState)
      .addNode("conversation", callModel)
      .addNode("summarize", summarize)
      .addEdge(START, "conversation")
      .addConditionalEdges("conversation", shouldContinue)
      .addEdge("summarize", END);

    return workflow.compile({ checkpointer: this.checkpointer });
  }
  // ===================================================== 
  // 🔹 PUBLIC API
  // ===================================================== 
  async invokeTicketAgent(
    userPrompt: string,
    userId: string,
    projectId: string,
    analyze?: boolean
  ) {
    console.log({ userPrompt });

    const { agent, client, promptUserId } = await this.initAgent(userId, projectId, analyze);

    let prompt: string = userPrompt;
    if (analyze) {
      prompt = `${userPrompt}, userId is ${promptUserId}, provide an analysis and recommendation`;
    } else {
      prompt = `${userPrompt}, userId is ${promptUserId}`;
    }

    try {
      const response = await agent.invoke({
        messages: [new HumanMessage(prompt),],
      });

      if (analyze) {
        const structured = (response as any).structuredResponse;
        return structured ?? null;
      }

      return response.messages?.at(-1)?.content ?? null;

    } finally {
      // Cleanup client after use
      await this.closeClient(client);
    }
  }

  async streamTicketAgent(
    userPrompt: string,
    userId: string,
    projectId: string,
  ) {
    const { agent, client } = await this.initAgent(userId, projectId);

    try {
      const stream = await agent.stream({
        messages: [new HumanMessage(userPrompt)],
      });

      const chunks: any[] = [];
      for await (const chunk of stream) {
        chunks.push(chunk);
      }
      return chunks;
    } finally {
      // Cleanup client after use
      await this.closeClient(client);
    }
  }

  async startConversation(
    sessionId: string,
    userPrompt: string,
    userId: string,
    projectId: string,
  ) {
    const { graph, client } = await this.initAgent(userId, projectId);

    try {
      const messages: BaseMessage[] = [
        new SystemMessage({
          id: uuidv4(),
          content: `Ticket id is: ${sessionId}, User: ${userId}`,
        }),
        new HumanMessage(userPrompt),
      ];

      const response = await graph.invoke(
        { messages },
        { configurable: { thread_id: sessionId } },
      );

      return this.getLastAIMessage(response);
    } finally {
      // Cleanup client after use
      await this.closeClient(client);
    }
  }

  private getLastAIMessage(response: any): string | null {
    const messages: BaseMessage[] = response?.messages ?? [];
    const last = messages[messages.length - 1];
    return typeof last?.content === "string" ? last.content : null;
  }

  // ===================================================== 
  // 🔹 CLIENT CLEANUP
  // ===================================================== 
  private async closeClient(client: MultiServerMCPClient) {
    try {
      await client.close();
      this.activeClients.delete(client);
      this.logger.log("MCP client closed");
    } catch (err) {
      this.logger.error("Error closing MCP client:", err);
    }
  }

  // ===================================================== 
  // 🔹 MODULE CLEANUP
  // ===================================================== 
  async onModuleDestroy() {
    const closePromises = Array.from(this.activeClients).map((client) =>
      client.close().catch((err) =>
        this.logger.error("Error closing MCP client:", err)
      )
    );

    await Promise.all(closePromises);
    this.activeClients.clear();
    this.logger.log("All MCP clients closed");
  }
}
