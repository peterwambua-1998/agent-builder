import { Injectable, Logger, Inject } from '@nestjs/common';
import { StructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import { createAgent, trimMessages, createMiddleware } from 'langchain';
import { SystemMessage, HumanMessage, ToolMessage } from '@langchain/core/messages';
import type { PGVectorStore } from '@langchain/community/vectorstores/pgvector';
import { ChatOpenAI } from '@langchain/openai';
import { v4 as uuidv4 } from 'uuid';
import { MemorySaver } from '@langchain/langgraph';
import { Ticket } from '../../tickets/models/ticket.model';
import { VECTOR_STORE, TicketVectorStoreService } from '../vector/vectorStore';
import { IntergrationService } from './myModel';
import { WorkflowSyncService } from '../../routing/services/workflow-sync.service';

/**
 * Request for getting AI assistance on a ticket
 */
export interface TicketAssistanceRequest {
    ticket: Ticket;
    userId: string;
    query?: string;
}

/**
 * Response containing AI assistance for a ticket
 */
export interface TicketAssistanceResponse {
    suggestedArticles: {
        title: string;
        url?: string;
        contentSnippet: string;
        confidenceScore: number;
    }[];
    draftResponse?: string;
    autoResolveSuggested: boolean;
    knowledgeGapDetected: boolean;
}

// Knowledge Base Search Tool
class KnowledgeBaseSearchTool extends StructuredTool {
    name = 'knowledge_base_search';
    description = 'Search for articles in the knowledge base to help answer a user query from a ticket.';
    schema = z.object({
        query: z.string().describe('The search query')
    });

    constructor(
        private readonly store: PGVectorStore,
        private readonly logger: Logger,
        private context: { userId: string, selectedKnowledgeBases: string[] }
    ) {
        super();
    }

    async _call(input: z.infer<typeof this.schema>): Promise<string> {
        try {
            const query = input.query.trim();
            this.logger.debug(`KnowledgeSearchTool called with query: ${query}`);

            if (!this.context.userId) {
                return JSON.stringify({ success: false, articles: [], message: 'User ID is required.' });
            }

            if (!this.context.selectedKnowledgeBases?.length) {
                return JSON.stringify({ success: false, articles: [], message: 'No knowledge bases selected.' });
            }

            const filter: any = {
                userId: this.context.userId,
                sourceId: { in: this.context.selectedKnowledgeBases }
            };

            const retrievedDocs = await this.store.similaritySearchWithScore(query, 5, filter);

            if (retrievedDocs.length === 0) {
                return JSON.stringify({ success: false, articles: [] });
            }

            const articles = retrievedDocs.map(([doc, score]) => ({
                title: doc.metadata.title || 'Untitled Document',
                contentSnippet: doc.pageContent.substring(0, 500) + '...',
                confidenceScore: score
            }));

            return JSON.stringify({ success: true, articles });
        } catch (error) {
            this.logger.error('Error in KnowledgeSearchTool:', error);
            return JSON.stringify({ success: false, message: error.message, articles: [] });
        }
    }
}

// Direct Question Tool
class DirectQuestionTool extends StructuredTool {
    name = 'direct_question';
    description = 'Answer a direct question about the ticket.';
    schema = z.object({
        question: z.string().describe('The question to answer')
    });

    constructor(
        private readonly llm: ChatOpenAI,
        private readonly logger: Logger,
        private ticketContext: { subject: string; description: string }
    ) {
        super();
    }

    async _call(input: z.infer<typeof this.schema>): Promise<string> {
        try {
            const prompt = `Based on the following ticket, answer the question:
            
Ticket Subject: ${this.ticketContext.subject}
Ticket Description: ${this.ticketContext.description}

Question: ${input.question}`;

            const response = await this.llm.invoke([new HumanMessage(prompt)]);
            return typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
        } catch (error) {
            this.logger.error('Error in DirectQuestionTool:', error);
            return `Error: ${error.message}`;
        }
    }
}

@Injectable()
export class TicketRagService {
    private readonly logger = new Logger(TicketRagService.name);
    private checkpointer = new MemorySaver();

    constructor(
        @Inject(VECTOR_STORE) private readonly vectorStoreService: TicketVectorStoreService,
        private readonly intergrationService: IntergrationService,
        private readonly workflowSyncService: WorkflowSyncService
    ) {}

    private generateSystemPrompt(ticket: Ticket, query?: string): string {
        const base = `You are an AI assistant for customer support.
Ticket Subject: ${ticket.subject}
Ticket Description: ${ticket.description}

Your goal is to help resolve this ticket.
1. Use 'knowledge_base_search' to find relevant articles.
2. If a specific question is asked via 'direct_question', answer it.
3. Finally, output a JSON response with a draft reply and suggested articles.

CRITICAL: Return ONLY valid JSON in this format:
{
  "draftResponse": "string",
  "autoResolveSuggested": boolean,
  "suggestedArticles": [ { "title": "string", "contentSnippet": "string", "confidenceScore": number } ],
  "knowledgeGap": boolean
}
No markdown. No code blocks.`;

        if (query) {
            return `${base}\n\nUser explicitly asked: "${query}". Address this in your search/response.`;
        }
        return base;
    }

    async getAssistance(request: TicketAssistanceRequest): Promise<TicketAssistanceResponse> {
        this.logger.log(`Getting AI assistance for ticket ${request.ticket.id}`);

        try {
            const activeWorkflows = await this.workflowSyncService.getActiveWorkflows(request.ticket.project_id);
            const activeWorkflow = activeWorkflows.find(w => w.isActive) || activeWorkflows[0];

            const selectedKnowledgeBases = activeWorkflow?.knowledgebases?.map(kb => kb.adminKnowledgebaseId) || [];
            const modelConfig = {
                chatModel: activeWorkflow?.configuration?.chatModel,
                embeddingModel: activeWorkflow?.configuration?.embeddingModel,
                temperature: activeWorkflow?.configuration?.temperature ?? 0
            };

            const llm = await this.intergrationService.getMyModel(
                request.userId,
                modelConfig.chatModel,
                modelConfig.temperature
            );

            const vectorStore = await this.vectorStoreService.getStore(request.userId, modelConfig.embeddingModel);

            const tools: StructuredTool[] = [
                new KnowledgeBaseSearchTool(vectorStore, this.logger, {
                    userId: request.userId,
                    selectedKnowledgeBases
                })
            ];

            if (request.query) {
                // For direct question tool, we reuse the same LLM instance (cast if needed)
                tools.push(new DirectQuestionTool(llm as ChatOpenAI, this.logger, {
                    subject: request.ticket.subject,
                    description: request.ticket.description
                }));
            }

            // Middleware
            const contextMiddleware = createMiddleware({
                name: 'ContextManagement',
                beforeModel: async (state) => {
                    const systemPrompt = this.generateSystemPrompt(request.ticket, request.query);
                    const messages = await trimMessages(state.messages, {
                        strategy: 'last',
                        maxTokens: 1000,
                        startOn: 'human',
                        endOn: ['human', 'tool'],
                        tokenCounter: (msgs) => msgs.length * 100 // Estimate
                    });
                    return {
                        messages: [new SystemMessage(systemPrompt), ...messages]
                    };
                }
            });

            const agent = createAgent({
                model: llm,
                tools,
                checkpointer: this.checkpointer,
                middleware: [contextMiddleware]
            });

            const threadId = uuidv4();
            const inputs = {
                messages: [new HumanMessage({ content: request.query || "Analyze this ticket and provide assistance." })]
            };

            let finalState: any;
            for await (const step of await agent.stream(inputs, { configurable: { thread_id: threadId } })) {
                finalState = step;
            }

            // Extract response
            const lastStepKey = Object.keys(finalState).pop();
            console.log('Final State:', finalState);
            const lastStep = lastStepKey ? finalState[lastStepKey] : null;
            const messages = lastStep?.messages || [];
            const lastMsg = messages[messages.length - 1];
            const content = lastMsg?.content || "{}";

            // Parse JSON
            let parsed: any = {};
            try {
                const cleaned = (typeof content === 'string' ? content : JSON.stringify(content))
                    .replace(/```json/g, '').replace(/```/g, '').trim();
                parsed = JSON.parse(cleaned);
            } catch (e) {
                this.logger.error('Failed to parse agent response', e);
            }

            return {
                draftResponse: parsed.draftResponse || '',
                autoResolveSuggested: !!parsed.autoResolveSuggested,
                suggestedArticles: parsed.suggestedArticles || [],
                knowledgeGapDetected: !!parsed.knowledgeGap
            };

        } catch (error) {
            this.logger.error('Error in getAssistance:', error);
            throw error;
        }
    }
}
