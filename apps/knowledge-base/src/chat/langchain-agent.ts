// import { Injectable, Logger, Inject } from '@nestjs/common';
// import { Annotation, StateGraph, START, END } from '@langchain/langgraph';
// import { ToolNode, toolsCondition } from '@langchain/langgraph/prebuilt';
// import {
//     HumanMessage,
//     AIMessage,
//     SystemMessage,
//     ToolMessage,
//     isAIMessage,
//     BaseMessage,
//     trimMessages,
// } from '@langchain/core/messages';
// import { tool } from '@langchain/core/tools';
// import { z } from 'zod';
// import { PGVectorStore } from '@langchain/community/vectorstores/pgvector';
// import { VECTOR_STORE, KnowledgeBaseVectorStoreService } from '../vector/vectorstore';
// import { ChatOpenAI } from '@langchain/openai';
// import { v4 as uuidv4 } from 'uuid';
// import { POSTGRES_POOL } from '../vector/postgresPool';
// import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
// import { IntergrationService } from '../services/myModels';

// /**
//  * Cart configuration for product results
//  */
// export interface CartConfig {
//     showAddToCartButton?: boolean;
//     addToCartButtonLabel?: string;
//     cartVariableId?: string;
// }

// /**
//  * Knowledge query request interface
//  */
// export interface KnowledgeQueryRequest {
//     question: string;
//     projectId: string;
//     userId: string;
//     selectedKnowledgeBases: string[];
//     includeCatalog: boolean;
//     instructions?: string;
//     selectedModel?: string;
//     temperature?: number;
//     sessionId?: string;
//     cartConfig?: CartConfig;
// }

// /**
//  * Knowledge query response interface
//  */
// export interface KnowledgeQueryResponse {
//     answer: string;
//     toolsUsed: string[];
//     sessionId: string;
// }

// /**
//  * Extended MessagesState with additional fields for RAG workflow
//  */
// const RAGState = Annotation.Root({
//     messages: Annotation<BaseMessage[]>({
//         reducer: (x, y) => x.concat(y),
//         default: () => []
//     }),
//     question: Annotation<string>({
//         reducer: (_, action) => action,
//         default: () => ''
//     }),
//     userId: Annotation<string>({
//         reducer: (_, action) => action,
//         default: () => ''
//     }),
//     projectId: Annotation<string>({
//         reducer: (_, action) => action,
//         default: () => ''
//     }),
//     selectedKnowledgeBases: Annotation<string[]>({
//         reducer: (_, action) => action,
//         default: () => []
//     }),
//     includeCatalog: Annotation<boolean>({
//         reducer: (_, action) => action,
//         default: () => true
//     }),
//     selectedModel: Annotation<string | undefined>({
//         reducer: (_, action) => action,
//         default: () => undefined
//     }),
//     temperature: Annotation<number>({
//         reducer: (_, action) => action,
//         default: () => 0.7
//     }),
//     toolsUsed: Annotation<string[]>({
//         reducer: (x, y) => Array.from(new Set([...x, ...y])),
//         default: () => []
//     }),
//     instructions: Annotation<string>({
//         reducer: (_, action) => action,
//         default: () => ''
//     }),
//     cartConfig: Annotation<CartConfig | undefined>({
//         reducer: (_, action) => action,
//         default: () => undefined
//     })
// });

// /**
//  * Modernized RAG Agent using latest LangChain/LangGraph patterns
//  * Features:
//  * - Modern tool binding with @tool decorator and bind_tools()
//  * - State management with add_messages reducer
//  * - Checkpoint persistence with PostgreSQL
//  * - Automatic message history management
//  */
// @Injectable()
// export class ModernRagAgent {
//     private logger = new Logger(ModernRagAgent.name);
//     private llm: ChatOpenAI;

//     constructor(
//         @Inject(VECTOR_STORE) private readonly vectorStoreService: KnowledgeBaseVectorStoreService,
//         @Inject(POSTGRES_POOL) private checkpointer: PostgresSaver,
//         private readonly intergrationService: IntergrationService
//     ) {}
//     /**
//      * Create product search tool using modern @tool decorator
//      */
//     private createProductSearchTool(
//         userId: string,
//         projectId: string,
//         selectedKnowledgeBases: string[]
//     ) {
//         return tool(
//             async ({ query }: { query: string }): Promise<string> => {
//                 console.log('query', query);

//                 try {
//                     this.logger.debug(
//                         `ProductSearchTool called with query: ${query}`
//                     );

//                     if (!selectedKnowledgeBases.includes('catalog')) {
//                         return JSON.stringify({
//                             type: 'error',
//                             message:
//                                 'Product search is not available. The catalog knowledge base is not selected.'
//                         });
//                     }

//                     const filter = {
//                         type: 'product',
//                         userId,
//                         projectId
//                     };

//                     const store = await this.vectorStoreService.getStore(userId);
//                     const retrievedDocs =
//                         await store.similaritySearch(
//                             query,
//                             6,
//                             filter
//                         );

//                     if (retrievedDocs.length === 0) {
//                         return JSON.stringify({
//                             type: 'text',
//                             message:
//                                 'No relevant products found in the catalog.'
//                         });
//                     }

//                     const serialized = retrievedDocs
//                         .map((doc) => {
//                             const productName =
//                                 doc.metadata.productName ||
//                                 doc.metadata.title ||
//                                 'Unknown Product';
//                             const price = doc.metadata.price
//                                 ? ` - Price: ${doc.metadata.price}`
//                                 : '';
//                             const sku = doc.metadata.sku
//                                 ? ` - SKU: ${doc.metadata.sku}`
//                                 : '';
//                             return `Product: ${productName}${price}${sku}\nDetails: ${doc.pageContent}`;
//                         })
//                         .join('\n\n');

//                     const images: any[] = retrievedDocs
//                         .map((doc) => {
//                             const imgs = doc.metadata.images || [];
//                             return imgs
//                                 .map((img: any) => {
//                                     if (typeof img === 'string') {
//                                         return { url: img };
//                                     } else if (img && img.url) {
//                                         return img;
//                                     }
//                                     return null;
//                                 })
//                                 .filter(Boolean);
//                         })
//                         .flat()
//                         .filter(
//                             (img: any) =>
//                                 img && img.url && img.url.trim() !== ''
//                         )
//                         .slice(0, 6);

//                     const products = retrievedDocs
//                         .map((doc) => ({
//                             id: doc.metadata.productId,
//                             name:
//                                 doc.metadata.productName ||
//                                 doc.metadata.title ||
//                                 'Unknown Product',
//                             description: doc.pageContent,
//                             price: doc.metadata.price || 0,
//                             sku: doc.metadata.sku,
//                             productType: doc.metadata.productType,
//                             images: (doc.metadata.images || [])
//                                 .map((img: any) => {
//                                     if (typeof img === 'string') {
//                                         return { url: img };
//                                     } else if (img && img.url) {
//                                         return img;
//                                     }
//                                     return null;
//                                 })
//                                 .filter(Boolean),
//                             variants: (doc.metadata.variants || []).map(
//                                 (variant: any) => ({
//                                     id: variant.id,
//                                     name: variant.name
//                                 })
//                             ),
//                             stock: doc.metadata.stock
//                         }))
//                         .filter((p) => p.id);

//                     return JSON.stringify({
//                         type: images.length > 0 ? 'text_with_images' : 'text',
//                         message: serialized,
//                         images: images.length > 0 ? images : undefined,
//                         products: products.length > 0 ? products : undefined
//                     });
//                 } catch (error) {
//                     this.logger.error('Error in ProductSearchTool:', error);
//                     return JSON.stringify({
//                         type: 'error',
//                         message: `Error retrieving products: ${error.message}`
//                     });
//                 }
//             },
//             {
//                 name: 'product_search',
//                 description:
//                     'Search for products in the catalog. Use this for queries about products information. Input should be a search query string.',
//                 schema: z.object({
//                     query: z.string().describe('The product search query')
//                 })
//             }
//         );
//     }

//     /**
//      * Create document search tool using modern @tool decorator
//      */
//     private createDocumentSearchTool(
//         userId: string,
//         selectedKnowledgeBases: string[]
//     ) {
//         return tool(
//             async ({ query }: { query: string }): Promise<string> => {
//                 try {
//                     this.logger.debug(
//                         `DocumentSearchTool called with query: ${query}`
//                     );

//                     const datasourceIds = selectedKnowledgeBases.filter(
//                         (id) => id !== 'catalog'
//                     );

//                     if (datasourceIds.length === 0) {
//                         return 'Document search is not available. No document knowledge bases are selected.';
//                     }

//                     const filter: any = {
//                         userId
//                     };

//                     if (datasourceIds.length > 0) {
//                         filter.sourceId = { in: datasourceIds };
//                     }

//                     const store = await this.vectorStoreService.getStore(userId);
//                     const retrievedDocs =
//                         await store.similaritySearch(
//                             query,
//                             6,
//                             filter
//                         );

//                     if (retrievedDocs.length === 0) {
//                         return 'No relevant documents found in the knowledge base.';
//                     }

//                     const serialized: string = retrievedDocs
//                         .map((doc) => {
//                             const title =
//                                 doc.metadata.title ||
//                                 doc.metadata.source ||
//                                 'Document';
//                             const source = doc.metadata.source
//                                 ? ` (Source: ${doc.metadata.source})`
//                                 : '';
//                             return `Document: ${title}${source}\nContent: ${doc.pageContent}`;
//                         })
//                         .join('\n\n');

//                     return serialized;
//                 } catch (error) {
//                     this.logger.error('Error in DocumentSearchTool:', error);
//                     return `Error retrieving documents: ${error.message}`;
//                 }
//             },
//             {
//                 name: 'document_search',
//                 description:
//                     'Search for information in uploaded documents, web pages, images, audio, video transcripts, and other content. Input should be the search query.',
//                 schema: z.object({
//                     query: z.string().describe('The document search query')
//                 })
//             }
//         );
//     }

//     /**
//      * Build the RAG workflow using modern LangGraph patterns
//      * - Uses bind_tools() for tool binding instead of manual configuration
//      * - Implements toolsCondition for automatic routing
//      * - Manages messages with built-in reducers
//      */
//     async buildWorkflow(
//         userId: string,
//         projectId: string,
//         selectedKnowledgeBases: string[],
//         instructions?: string,
//         selectedModel?: string,
//         temperature: number = 0.7,
//         cartConfig?: CartConfig
//     ) {
//         const availableTools: any[] = [];

//         const catalogSelected = selectedKnowledgeBases.includes('catalog');
//         const datasourceIds = selectedKnowledgeBases.filter(
//             (id) => id !== 'catalog'
//         );
//         const userLLM = await this.intergrationService.getMyModel(userId, selectedModel, temperature);

//         this.llm = userLLM;

//         // Create tools based on selected knowledge bases
//         if (catalogSelected) {
//             availableTools.push(
//                 this.createProductSearchTool(
//                     userId,
//                     projectId,
//                     selectedKnowledgeBases
//                 )
//             );
//         }

//         if (datasourceIds.length > 0) {
//             availableTools.push(
//                 this.createDocumentSearchTool(userId, selectedKnowledgeBases)
//             );
//         }

//         // Modern tool binding - replaces bindTools from older versions
//         const modelWithTools = this.llm.bindTools(availableTools, {
//             tool_choice: 'required'
//         });

//         // Create ToolNode with modern error handling
//         const toolNode = new ToolNode(availableTools, {
//             handleToolErrors: true
//         });

//         /**
//          * Agent node: Call model with tools
//          * Modern pattern uses bind_tools() and lets toolsCondition route
//          */
//         const agentNode = async (state: typeof RAGState.State) => {
//             console.log('state.messages', state.messages);

//             this.logger.debug(
//                 `Agent invoked with ${state.messages.length} messages`
//             );

//             const trimmedMessages = (await trimMessages(state.messages, {
//                 strategy: 'last',
//                 maxTokens: 500,
//                 startOn: 'human',
//                 endOn: ['human', 'tool'],
//                 tokenCounter: this.llm.getNumTokens.bind(this.llm)
//             })) as BaseMessage[];

            

//             const response = await modelWithTools.invoke(trimmedMessages);
//             return {
//                 messages: [response]
//             };
//         };

//         /**
//          * Generate node: Create final response
//          * Uses modern message filtering and prompt generation
//          */
//         const generateNode = async (state: typeof RAGState.State) => {
//             this.logger.debug('Generate node processing response');

//             const {
//                 question,
//                 instructions: customInstructions,
//                 cartConfig: config
//             } = state;

//             // Modern approach: trim messages to maintain token budget
//             // Keeps last N messages while preserving human-tool interaction pairs
//             // console.log('this.llm.getNumTokens', this.llm.getNumTokens(this.llm))
//             const trimmedMessages = (await trimMessages(state.messages, {
//                 strategy: 'last',
//                 maxTokens: 500,
//                 startOn: 'human',
//                 endOn: ['human', 'tool'],
//                 tokenCounter: this.llm.getNumTokens.bind(this.llm)
//             })) as BaseMessage[];

//             // Get recent tool messages for context
//             let recentToolMessages: ToolMessage[] = [];
//             for (let i = trimmedMessages.length - 1; i >= 0; i--) {
//                 const message = trimmedMessages[i];
//                 if (message instanceof ToolMessage) {
//                     recentToolMessages.push(message);
//                 } else {
//                     break;
//                 }
//             }

//             // let recentToolMessages: ToolMessage[] = [];
//             // for (let i = state["messages"].length - 1; i >= 0; i--) {
//             //     let message = state["messages"][i];
//             //     if (message instanceof ToolMessage) {
//             //         recentToolMessages.push(message);
//             //     } else {
//             //         break;
//             //     }
//             // }

//             const toolMessages = recentToolMessages.reverse();
//             const lastToolMessage = toolMessages[toolMessages.length - 1];
//             const toolName = lastToolMessage?.name;
//             const docsContent = toolMessages
//                 .map((doc) => doc.content)
//                 .join('\n');

//             // Generate appropriate prompt based on tool used
//             const generatedPrompt = await this.generatePrompt(
//                 toolName,
//                 customInstructions,
//                 cartConfig
//             );

//             const systemMessageContent = `
//          You are a precise and helpful assistant specialized in answering questions

//                 IMPORTANT RULES:
//                 1. ONLY use the Use the Retrieved Knowledge to answer User question and do not add any extra information in your reply is its not included in the Retrieved Knowledge.
//                 2. If you don't know the answer, just say that you don't know.
//                 3. Be direct and concise in your responses
//                 4. You can only respond with message outside the knowledge if user is greeting you or saying thanks.
//                 5. If you are responding to a greeting or thanks, keep the response very brief and polite.


//                 Retrieved Knowledge: ${docsContent}

//                 Always answer in JSON format as specified below.

//                 User question: ${question}

//                 ${generatedPrompt}
//       `;

//             // Filter conversation messages (exclude tool calls from AI messages)
//             const conversationMessages = trimmedMessages.filter(
//                 (message) =>
//                     message instanceof HumanMessage ||
//                     message instanceof SystemMessage ||
//                     (message instanceof AIMessage &&
//                         (!message.tool_calls ||
//                             message.tool_calls.length === 0))
//             );

//             const prompt = [
//                 new SystemMessage(systemMessageContent),
//                 ...conversationMessages
//             ];

//             const response = await this.llm.invoke(prompt);

//             console.log('response', response);

//             return {
//                 messages: [response]
//             };
//         };

//         // Build graph using modern StateGraph
//         const graphBuilder = new StateGraph(RAGState)
//             .addNode('agent', agentNode)
//             .addNode('tools', toolNode)
//             .addNode('generate', generateNode)
//             .addEdge(START, 'agent')
//             .addConditionalEdges('agent', toolsCondition, {
//                 __end__: END,
//                 tools: 'tools'
//             })
//             .addEdge('tools', 'generate')
//             .addEdge('generate', END);

//         // Compile with checkpointer for persistence
//         return graphBuilder.compile({ checkpointer: this.checkpointer });
//     }

//     /**
//      * Execute knowledge query through the RAG workflow
//      */
//     async query(
//         request: KnowledgeQueryRequest
//     ): Promise<KnowledgeQueryResponse> {
//         try {
//             const {
//                 question,
//                 projectId,
//                 userId,
//                 selectedKnowledgeBases,
//                 includeCatalog,
//                 instructions,
//                 selectedModel,
//                 temperature,
//                 sessionId
//             } = request;

//             if (
//                 !selectedKnowledgeBases ||
//                 selectedKnowledgeBases.length === 0
//             ) {
//                 return {
//                     answer: 'Please select at least one knowledge base (catalog or document sources) to search.',
//                     toolsUsed: [],
//                     sessionId: sessionId || uuidv4()
//                 };
//             }

//             // Build workflow for this query
//             const app = await this.buildWorkflow(
//                 userId,
//                 projectId,
//                 selectedKnowledgeBases,
//                 instructions,
//                 selectedModel,
//                 temperature,
//                 request.cartConfig
//             );

//             const activeSessionId = sessionId || uuidv4();

//             const inputs = {
//                 messages: [
//                     new HumanMessage({
//                         id: uuidv4(),
//                         content: question
//                     })
//                 ],
//                 question,
//                 projectId,
//                 userId,
//                 selectedKnowledgeBases,
//                 includeCatalog,
//                 selectedModel,
//                 temperature,
//                 toolsUsed: [],
//                 instructions,
//                 cartConfig: request.cartConfig
//             };

//             // Modern pattern: use configurable thread_id
//             const threadConfig = {
//                 configurable: { thread_id: 'PETER1234' + projectId }
//             };

//             let finalResponse: any = null;
//             const toolsUsed: string[] = [];
//             // Stream results from graph
//             for await (const step of await app.stream(inputs, threadConfig)) {
//                 finalResponse = step;
//                 let allMessages: BaseMessage[] = [];

//                 // Extract messages from the node outputs
//                 // Each step has messages under a node name (e.g., 'agent', 'tools', 'generate')
//                 for (const [nodeName, nodeOutput] of Object.entries(step)) {
//                     if (
//                         nodeOutput &&
//                         typeof nodeOutput === 'object' &&
//                         'messages' in nodeOutput
//                     ) {
//                         const nodeMessages = (nodeOutput as any).messages;
//                         if (Array.isArray(nodeMessages)) {
//                             allMessages = nodeMessages;
//                             const lastMessage =
//                                 nodeMessages[nodeMessages.length - 1];

//                             // Track tools used (modern pattern: from tool_calls array)
//                             if (
//                                 isAIMessage(lastMessage) &&
//                                 lastMessage.tool_calls?.length
//                             ) {
//                                 lastMessage.tool_calls.forEach((toolCall) => {
//                                     if (!toolsUsed.includes(toolCall.name)) {
//                                         toolsUsed.push(toolCall.name);
//                                     }
//                                 });
//                             }
//                         }
//                     }
//                 }
//             }

//             // Extract final answer from AI messages without tool calls
//             const aiMessages = (finalResponse.generate?.messages || []).filter(
//                 (msg: AIMessage) =>
//                     isAIMessage(msg) &&
//                     (!msg.tool_calls || msg.tool_calls.length === 0)
//             );

//             const lastAIMessage = aiMessages[aiMessages.length - 1];
//             const answer = lastAIMessage?.content || 'No response generated';

//             this.logger.log('Query completed successfully');

//             return {
//                 answer,
//                 toolsUsed,
//                 sessionId: activeSessionId
//             };
//         } catch (error) {
//             this.logger.error('Error in query method', error.stack);
//             return {
//                 answer: JSON.stringify({
//                     type: 'text',
//                     message: 'An error occurred while processing your request.'
//                 }),
//                 toolsUsed: [],
//                 sessionId: request.sessionId || uuidv4()
//             };
//         }
//     }

//     /**
//      * Generate prompt based on tool used
//      * Handles different response formats for product search vs documents
//      */
//     private async generatePrompt(
//         toolName: string | undefined,
//         instructions: string | undefined,
//         cartConfig?: CartConfig
//     ): Promise<string> {
//         if (!toolName) {
//             return 'Return JSON response in format: { type: "text", message: <your answer> }';
//         }

//         if (toolName === 'product_search') {
//             return `
//         Understand user question and if the question requires you to return images then return json in the format
//                 product variant can have multiple images.
//                 {
//                     "type":
//                     "text_with_images",
//                     "message": <your answer>,
//                     "variants": [
//                         {
//                             "id": <variant id>,
//                             "name": <variant name>,
//                             sku: <variant sku>,
//                             price: <variant price>,
//                             "productId": <product id>,
//                             "images": [
//                                 { "url": "<image_url_1>", "alt": "<alt text>" },
//                                 { "url": "<image_url_2>", "alt": "<alt text>" }
//                             ],
//                             "slots": [
//                                 {
//                                     "startTime": "<start time ISO or string>",
//                                     "endTime": "<end time ISO or string>",
//                                     "status": "Available"
//                                 }
//                             ]
//                         },
//                         {
//                             "id": <variant id>,
//                             "name": <variant name>,
//                             sku: <variant sku>,
//                             price: <variant price>,
//                             "productId": <product id>,
//                             "images": [
//                                 { "url": "<image_url_1>", "alt": "<alt text>" },
//                                 { "url": "<image_url_2>", "alt": "<alt text>" }
//                             ],
//                             "slots": []
//                         }
//                     ]
//                 }
//                 where variants is an array of product variants in the product and each variant has the format
//                 {
//                     "id": <variant id>,
//                     name: <variant name>,
//                     sku: <variant sku>,
//                     price: <variant price>,
//                     "productId": <product id>,
//                     images: [
//                         { url: <image_url>, alt: <alt text> },
//                         ...
//                     ],
//                      "slots": [
//                         { "startTime": "...", "endTime": "...", "status": "..." }
//                     ]
//                 }


//                 and images is an array of image objects with url and optional alt text.
//                 and slots is an array of available booking slots found in the product details text. Look for "Available Booking Slots" or similar patterns in the retrieved text.

//                 Examples of questions requiring images:
//                 - "Give me more details about [product name]"
//                 - "Show me images of [product name]"
//                 - "Show me pictures of [product name]"
//                 Examples of questions NOT requiring images:
//                 - "What products do you have?"
//                 - "What is the price of [product name]?"
//                 - "Do you have [product name] in stock?"

//                 if the question requires you to return text only then return json in the format
//                 { "type": "text", "message": <your answer> }.

//                 CONSIDERATIONS:
//                 1. if user is asking about a product that is not in the retrieved knowledge then respond with { "type": "text", "message": "The product is not available" }.
//                 2. If the product text contains "Available Booking Slots", extract them and populate the "slots" array in the JSON.
//                 3. Do not wrap the response in markdown code blocks (e.g., \`\`\`json ... \`\`\`). Return raw JSON only.
//       `;
//         }

//         return `
//       ${instructions ? `Instructions: ${instructions}` : ''}
//       Return JSON response in format: { type: "text", message: <your answer as plain text> }
//       Note: Ensure the message field contains only plain text, not nested JSON.
//     `;
//     }
// }