import { Injectable, Logger, Inject } from '@nestjs/common';
import { StructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import {
    createAgent,
    createMiddleware,
    summarizationMiddleware,
    llmToolSelectorMiddleware,
    modelCallLimitMiddleware,
    ToolMessage,
    toolStrategy
} from 'langchain';
import { SystemMessage, HumanMessage, AIMessage } from '@langchain/core/messages';
import type { PGVectorStore } from '@langchain/community/vectorstores/pgvector';
import { v4 as uuidv4 } from 'uuid';
import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { KnowledgeBaseVectorStoreService, VECTOR_STORE } from '../vector/vectorstore';
import { IntergrationService } from '../services/myModels';
import { POSTGRES_POOL } from '../vector/postgresPool';
import { ChatOpenAI } from '@langchain/openai';

/**
 * Cart configuration for product results
 */
export interface CartConfig {
    showAddToCartButton?: boolean;
    addToCartButtonLabel?: string;
    cartVariableId?: string;
}

/**
 * Knowledge query request interface
 */
export interface KnowledgeQueryRequest {
    question: string;
    projectId: string;
    userId: string;
    selectedKnowledgeBases: string[];
    includeCatalog: boolean;
    instructions?: string;
    selectedModel?: string;
    temperature?: number;
    sessionId?: string;
    cartConfig?: CartConfig;
}

/**
 * Knowledge query response interface
 */
export interface KnowledgeQueryResponse {
    answer: string;
    toolsUsed: string[];
    sessionId: string;
}

/**
 * Enhanced Zod Schema for Structured Output with Slot Booking Support
 */
const KnowledgeResponseSchema = z.object({
    type: z.enum([
        'text',
        'text_with_images',
        'variant_selection',
        'date_selection',
        'slot_selection',
        'error'
    ]).describe('The type of response. Use "variant_selection" when user needs to choose a variant. Use "date_selection" when user needs to pick a date and return return variants with date selection. Use "slot_selection" when showing available time slots. Use "text_with_images" when querying more information about product that is not bookable. Use "text" for regular answers.'),

    message: z.string().describe('The textual answer to the user question. Do not include markdown formatting.'),

    conversationContext: z.object({
        step: z.enum(['initial', 'variant_selection', 'date_selection', 'slot_selection', 'completed']).nullable().describe('Current step in the booking flow'),
        productId: z.string().nullable().describe('ID of the product being booked'),
        productName: z.string().nullable().describe('Name of the product being booked'),
        selectedVariantId: z.string().nullable().describe('ID of selected variant'),
        selectedVariantName: z.string().nullable().describe('Name of selected variant'),
        selectedDate: z.string().nullable().describe('Selected date in YYYY-MM-DD format'),
        intent: z.enum(['booking', 'product_info', 'general']).nullable().describe('User intent detected')
    }).nullable().describe('Context tracking for multi-turn booking conversations'),

    variants: z.array(z.object({
        id: z.string(),
        name: z.string(),
        sku: z.string().nullable().describe('Product SKU'),
        price: z.union([z.string(), z.number()]).nullable().describe('The price of the variant'),
        productType: z.string().nullable().describe('Product Type'),
        productId: z.string().nullable().describe('Product ID'),
        images: z.array(z.object({
            url: z.string(),
            alt: z.string().nullable()
        })).nullable().describe('Product images'),
        slots: z.array(z.object({
            id: z.string().describe('The unique identifier of the slot'),
            startTime: z.string().describe('ISO 8601 start time of the slot'),
            endTime: z.string().describe('ISO 8601 end time of the slot'),
            status: z.string().describe('Status of the slot, e.g., "Available" or "Booked"'),
            date: z.string().nullable().describe('Date of the slot in YYYY-MM-DD format')
        })).nullable().describe('Available booking slots for this variant'),
        availableDates: z.array(z.string()).nullable().describe('List of dates with available slots in YYYY-MM-DD format')
    })).nullable().describe('List of product variants/items if applicable to the query.'),

    selectedSlots: z.array(z.object({
        id: z.string().describe('The unique identifier of the slot'),
        startTime: z.string().describe('ISO 8601 start time of the slot'),
        endTime: z.string().describe('ISO 8601 end time of the slot'),
        date: z.string().nullable().describe('Date of the slot in YYYY-MM-DD format'),
        variantId: z.string(),
        variantName: z.string(),
        price: z.union([z.string(), z.number()]).nullable().describe('The price of the variant for this slot'),
        sku: z.string().nullable().describe('The SKU of the variant for this slot'),
        capacity: z.string().nullable().describe('capacity of slot')
    })).nullable().describe('Slots filtered based on user selection for final booking confirmation')
});

/**
 * Product Search Tool - Enhanced with Slot Information
 */
class ProductSearchTool extends StructuredTool {
    name = 'product_search';
    description = 'Search for products in the catalog. Use for product information queries and booking inquiries. Returns products with variants and available booking slots.';

    schema = z.object({
        query: z.string().describe('The product search query')
    });

    private vectorStoreService: KnowledgeBaseVectorStoreService;
    private userId: string;
    private projectId: string;
    private selectedKnowledgeBases: string[];
    private logger: Logger;

    constructor(
        vectorStoreService: KnowledgeBaseVectorStoreService,
        userId: string,
        projectId: string,
        selectedKnowledgeBases: string[],
        logger: Logger
    ) {
        super();
        this.vectorStoreService = vectorStoreService;
        this.userId = userId;
        this.projectId = projectId;
        this.selectedKnowledgeBases = selectedKnowledgeBases;
        this.logger = logger;
    }

    protected async _call(input: z.infer<typeof this.schema>): Promise<string> {
        try {
            this.logger.debug(`Product search: ${input.query}`);

            if (!this.selectedKnowledgeBases.includes('catalog')) {
                return JSON.stringify({
                    type: 'error',
                    message: 'Product search unavailable. Catalog not selected.'
                });
            }

            const filter = {
                type: 'product',
                userId: this.userId,
                projectId: this.projectId
            };

            const store = await this.vectorStoreService.getStore(this.userId);
            const retrievedDocs = await store.similaritySearch(input.query, 6, filter);

            if (retrievedDocs.length === 0) {
                return JSON.stringify({
                    type: 'text',
                    message: 'No relevant products found in catalog.'
                });
            }

            const serialized = retrievedDocs
                .map((doc) => {
                    const productName = doc.metadata.productName || doc.metadata.title || 'Unknown Product';
                    const price = doc.metadata.price ? ` - Price: ${doc.metadata.price}` : '';
                    const sku = doc.metadata.sku ? ` - SKU: ${doc.metadata.sku}` : '';
                    const hasSlots = (doc.metadata.slots && doc.metadata.slots.length > 0) ||
                        (doc.metadata.variants && doc.metadata.variants.some((v: any) => v.slots?.length > 0));
                    const bookable = hasSlots ? ' - Bookable Service' : '';
                    return `Product: ${productName}${price}${sku}${bookable}\nDetails: ${doc.pageContent}`;
                })
                .join('\n\n');

            const images = retrievedDocs
                .flatMap((doc) => {
                    const imgs = doc.metadata.images || [];
                    return imgs
                        .map((img: any) => {
                            if (typeof img === 'string') return { url: img };
                            if (img?.url) return img;
                            return null;
                        })
                        .filter(Boolean);
                })
                .filter((img: any) => img?.url?.trim())
                .slice(0, 6);

            const products = retrievedDocs
                .map((doc) => {
                    // Extract available dates from slots
                    const extractDatesFromSlots = (slots: any[]): string[] => {
                        if (!slots || slots.length === 0) return [];
                        const dates = new Set<string>();
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);

                        slots.forEach((slot: any) => {
                            if (slot.status === 'Available' || slot.status === 'available') {
                                const slotDate = slot.startTime ? new Date(slot.startTime) : null;
                                const date = slot.date || slot.startTime?.split('T')[0];

                                // FIX: Compare the actual date string, not the slotDate object
                                if (date && slotDate && slotDate >= today) {
                                    dates.add(date);
                                }
                            }
                        });
                        return Array.from(dates).sort();
                    };

                    return {
                        id: doc.metadata.productId,
                        name: doc.metadata.productName || doc.metadata.title || 'Unknown Product',
                        description: doc.pageContent,
                        sku: doc.metadata.sku,
                        productType: doc.metadata.productType,
                        images: (doc.metadata.images || [])
                            .map((img: any) => {
                                if (typeof img === 'string') return { url: img };
                                if (img?.url) return img;
                                return null;
                            })
                            .filter(Boolean),
                        variants: (doc.metadata.variants || []).map((variant: any) => {
                            const variantSlots = variant.slots || [];
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);

                            // Filter out past slots and only keep available future slots
                            const futureAvailableSlots = variantSlots.filter((slot: any) => {
                                const slotDate = slot.startTime ? new Date(slot.startTime) : null;
                                const isAvailable = slot.status === 'Available' || slot.status === 'available';
                                const isFuture = slotDate && slotDate >= today;
                                return isAvailable && isFuture;
                            });

                            return {
                                id: variant.id,
                                name: variant.name,
                                price: variant.price,
                                sku: variant.sku,
                                slots: futureAvailableSlots.map((slot: any) => ({
                                    ...slot,
                                    date: slot.date || slot.startTime?.split('T')[0],
                                    price: variant.price
                                })),
                                availableDates: extractDatesFromSlots(futureAvailableSlots)
                            };
                        }),
                        availableDates: extractDatesFromSlots(doc.metadata.slots || []),
                        stock: doc.metadata.stock,
                        hasVariants: doc.metadata.variants && doc.metadata.variants.length > 0,
                        isBookable: (doc.metadata.slots && doc.metadata.slots.length > 0) ||
                            (doc.metadata.variants && doc.metadata.variants.some((v: any) => v.slots?.length > 0))
                    };
                })
                .filter((p) => p.id);

            return JSON.stringify({
                images: images.length > 0 ? images : undefined,
                products: products.length > 0 ? products : undefined
            });
        } catch (error) {
            this.logger.error('Product search error:', error);
            return JSON.stringify({
                type: 'error',
                message: `Error retrieving products: ${error.message}`
            });
        }
    }
}

/**
 * Document Search Tool - Unchanged
 */
class DocumentSearchTool extends StructuredTool {
    name = 'document_search';
    description = 'Search for information in uploaded documents, web pages, and other content. Input should be the search query.';

    schema = z.object({
        query: z.string().describe('The document search query')
    });

    private vectorStoreService: KnowledgeBaseVectorStoreService;
    private userId: string;
    private selectedKnowledgeBases: string[];
    private logger: Logger;

    constructor(
        vectorStoreService: KnowledgeBaseVectorStoreService,
        userId: string,
        selectedKnowledgeBases: string[],
        logger: Logger
    ) {
        super();
        this.vectorStoreService = vectorStoreService;
        this.userId = userId;
        this.selectedKnowledgeBases = selectedKnowledgeBases;
        this.logger = logger;
    }

    protected async _call(input: z.infer<typeof this.schema>): Promise<string> {
        try {
            this.logger.debug(`Document search: ${input.query}`);

            const datasourceIds = this.selectedKnowledgeBases.filter((id) => id !== 'catalog');

            if (datasourceIds.length === 0) {
                return JSON.stringify({
                    type: 'text',
                    message: 'Document search unavailable. No document knowledge bases selected.',
                    variants: null,
                    selectedSlots: null,
                    conversationContext: null
                });
            }

            const filter: any = { userId: this.userId };
            if (datasourceIds.length > 0) {
                filter.sourceId = { in: datasourceIds };
            }

            const store = await this.vectorStoreService.getStore(this.userId);
            const retrievedDocs = await store.similaritySearch(input.query, 6, filter);

            if (retrievedDocs.length === 0) {
                return JSON.stringify({
                    type: 'text',
                    message: 'No relevant documents found in knowledge base.',
                    variants: null,
                    selectedSlots: null,
                    conversationContext: null
                });
            }

            const serialized = retrievedDocs
                .map((doc) => {
                    const title = doc.metadata.title || doc.metadata.source || 'Document';
                    const source = doc.metadata.source ? ` (Source: ${doc.metadata.source})` : '';
                    return `Document: ${title}${source}\nContent: ${doc.pageContent}`;
                })
                .join('\n\n');

            return JSON.stringify({
                type: 'text',
                message: serialized,
                variants: null,
                selectedSlots: null,
                conversationContext: null
            });
        } catch (error) {
            this.logger.error('Document search error:', error);
            return JSON.stringify({
                type: 'error',
                message: `Error retrieving documents: ${error.message}`,
                variants: null,
                selectedSlots: null,
                conversationContext: null
            });
        }
    }
}

/**
 * Production-Ready RAG Agent with Enhanced Slot Booking
 */
@Injectable()
export class ModernRagAgent {
    private logger = new Logger(ModernRagAgent.name);
    private vectorStoreService: KnowledgeBaseVectorStoreService;
    private checkpointer: PostgresSaver;
    private intergrationService: IntergrationService;

    constructor(
        @Inject(VECTOR_STORE) vectorStoreService: KnowledgeBaseVectorStoreService,
        @Inject(POSTGRES_POOL) checkpointer: PostgresSaver,
        intergrationService: IntergrationService
    ) {
        this.vectorStoreService = vectorStoreService;
        this.checkpointer = checkpointer;
        this.intergrationService = intergrationService;
    }

    /**
     * Generate dynamic system prompt based on tool usage and conversation context
     */
    private generateSystemPrompt(
        toolName: string | undefined,
        instructions: string | undefined,
        conversationHistory: any[],
        cartConfig?: CartConfig
    ): string {
        const baseRules = `
            You are a precise and helpful assistant.

            IMPORTANT RULES:
            1. ONLY use the Retrieved Knowledge to answer. Do not add extra information.
            2. If you don't know the answer, say so.
            3. Be direct and concise.
            4. You can respond outside knowledge only for greetings or thanks (keep brief).
            5. Always use tools to find information. Even if the question seems simple, use tool calling or function calling.
            6. In the json schema message property do not include markdown formatting. Never include markdown formatting in the message property.
        `.trim();

        if (!toolName) {
            return `${baseRules}`;
        }

        if (toolName === 'product_search') {
            return `
                ${baseRules}

                IF BOOKING FLOW RULES:
                7. For bookable products with MULTIPLE VARIANTS, use progressive drill-down:
                - First, help user select the variant (type: 'variant_selection')
                - Then, help user select a date (type: 'date_selection')
                - Finally, show available time slots for that date (type: 'slot_selection')
                8. For bookable products with SINGLE VARIANT or NO VARIANTS:
                - Skip variant selection
                - Ask for date preference (type: 'date_selection')
                - Then show slots for that date (type: 'slot_selection')
                9. ALWAYS populate conversationContext to track booking progress
                10. Filter slots to show ONLY 'Available' status slots (never show 'Booked' slots to users)

                BOOKING RESPONSE GUIDELINES:

                When answering about products:
                - If the product has booking slots (e.g., for appointments, reservations), identify this as a bookable service.
                - Check if the product has multiple variants by examining the 'variants' array.

                BOOKING FLOW DECISION TREE:

                USER IS ASKING ABOUT BOOKING - Follow this flow:

                1. INITIAL BOOKING REQUEST:
                - If product has MULTIPLE variants: Return type 'variant_selection' with all variants listed
                - If product has SINGLE/NO variants: Skip to step 2
                - Populate conversationContext.step = 'variant_selection' or 'date_selection'
                - For date selection make sure to return all dates
                - Populate conversationContext.intent = 'booking'

                2. AFTER VARIANT SELECTED (or if no variants):
                - Return type 'date_selection'
                - Show available dates from the selected variant's availableDates array and tell user to reply with a date
                - Populate conversationContext.selectedVariantId and conversationContext.step = 'date_selection'

                3. AFTER DATE SELECTED:
                - Return type 'slot_selection'
                - Filter slots for the selected date and variant
                - Show ONLY slots with status 'Available' (filter out 'Booked' slots)
                - Populate selectedSlots array with filtered slots, INCLUDING the variant's price and sku from retrieved knowledge
                - Populate conversationContext.selectedDate and conversationContext.step = 'slot_selection'
                - For slot selection inform user to click on the time they want to book
                

                4. AFTER SLOT SELECTED:
                - Return type 'text' confirming the booking details
                - Populate conversationContext.step = 'completed'
                
                USER IS ASKING ABOUT PRODUCT INFO (not booking):
                - Use 'text_with_images' type if returning product details with images
                - Include variants array if product has variants
                - Mention if product is bookable, but don't start booking flow
                - Use 'text' type for simple queries
                

                CRITICAL RULES FOR SLOTS IF APPROPRIATE:
                - ALWAYS filter out slots with status 'Booked' - NEVER show booked slots to users
                - ALWAYS filter out slots that have already passed - only show future available slots
                - Only show slots with status 'Available' AND startTime in the future
                - Group slots by date if showing multiple dates
                - Extract date from startTime if slot.date is not available

                STRUCTURED OUTPUT REQUIREMENTS:
                - Always use the appropriate 'type' based on the booking step
                - Always populate 'conversationContext' to maintain booking state for bookable products with slots
                - For 'variant_selection': Include variants array with basic info
                - For 'date_selection': Include availableDates in the selected variant
                - For 'slot_selection': Populate selectedSlots with filtered available slots only
                - Ensure message is conversational and guides user to next step
            `.trim();
        }

        return `
            ${baseRules}

            ${instructions ? `Instructions: ${instructions}\n` : ''}

            If you do not have enough information to answer, return type "text" with a message stating that.
        `.trim();
    }

    /**
     * Execute RAG query with enhanced slot booking support
     */
    async query(request: KnowledgeQueryRequest): Promise<KnowledgeQueryResponse> {
        try {
            const {
                question,
                projectId,
                userId,
                selectedKnowledgeBases,
                instructions,
                selectedModel,
                temperature = 0,
                sessionId
            } = request;

            if (!selectedKnowledgeBases?.length) {
                return {
                    answer: JSON.stringify({
                        type: 'text',
                        message: 'Please select at least one knowledge base to search.'
                    }),
                    toolsUsed: [],
                    sessionId: sessionId || uuidv4()
                };
            }

            const llm = await this.intergrationService.getMyModel(userId, selectedModel, temperature);

            // Build tools
            const tools: StructuredTool[] = [];
            const catalogSelected = selectedKnowledgeBases.includes('catalog');
            const datasourceIds = selectedKnowledgeBases.filter((id) => id !== 'catalog');
            const alwaysIncludeTools: string[] = [];

            if (catalogSelected) {
                alwaysIncludeTools.push('product_search');
                tools.push(
                    new ProductSearchTool(
                        this.vectorStoreService,
                        userId,
                        projectId,
                        selectedKnowledgeBases,
                        this.logger
                    )
                );
            }

            if (datasourceIds.length > 0) {
                alwaysIncludeTools.push('document_search');
                tools.push(
                    new DocumentSearchTool(
                        this.vectorStoreService,
                        userId,
                        selectedKnowledgeBases,
                        this.logger
                    )
                );
            }

            const toolsUsed: string[] = [];

            // Middleware 1: Force tool usage on first turn
            // Replace the existing forceToolMiddleware with:
            const forceToolMiddleware = createMiddleware({
                name: 'ForceToolUsage',
                wrapModelCall: async (request, handler) => {
                    const msgs = request.messages || [];
                    const isFirstLlmStep = msgs.length > 0 &&
                        msgs[msgs.length - 1].type === 'human';

                    if (isFirstLlmStep) {
                        // Force tool calling on first turn
                        const toolName = alwaysIncludeTools[0]; // Use first available tool
                        let newRequest;
                        if (typeof (request as any).override === 'function') {
                            newRequest = (request as any).override({
                                tool_choice: { type: "tool", name: toolName },
                                model_settings: { parallel_tool_calls: false }
                            });
                        } else {
                            newRequest = {
                                ...request,
                                tool_choice: { type: "tool", name: toolName },
                                model_settings: { parallel_tool_calls: false }
                            };
                        }
                        return await handler(newRequest);
                    }

                    return await handler(request);
                }
            });

            // Middleware 2: Enhanced Context Management with Conversation History
            const contextMiddleware = createMiddleware({
                name: 'ContextManagement',
                beforeModel: async (state) => {
                    let lastToolName: string | undefined;
                    for (let i = state.messages.length - 1; i >= 0; i--) {
                        const msg = state.messages[i];
                        if (msg.type === 'tool') {
                            lastToolName = (msg as any).name;
                            break;
                        }
                    }

                    const toolMessages = state.messages.filter(
                        (msg) => msg.type === 'tool'
                    );

                    // FIXED: Parse tool message content and extract the actual message
                    const docsContent = toolMessages
                        .map((msg) => {
                            try {
                                const parsed = JSON.parse(msg.content as string);
                                // Extract the actual message content from the JSON structure
                                return parsed.message || msg.content;
                            } catch (e) {
                                // If parsing fails, return raw content
                                return msg.content;
                            }
                        })
                        .join('\n\n');

                    // Extract conversation history for context
                    const conversationHistory = state.messages.filter(
                        (msg) => msg.type === 'human' || msg.type === 'ai'
                    );

                    const systemPromptString = this.generateSystemPrompt(
                        lastToolName,
                        instructions,
                        conversationHistory,
                        request.cartConfig
                    );

                    const finalSystemPrompt = `
${systemPromptString}

${docsContent ? `Retrieved Knowledge:\n${docsContent}\n` : ''}

Conversation History:
${conversationHistory.slice(-6).map(msg => `${msg.type === 'human' ? 'User' : 'Assistant'}: ${msg.content}`).join('\n')}

Current User Question: ${question}
                    `.trim();

                    // Return updated system message
                    return {
                        messages: [
                            new SystemMessage(finalSystemPrompt),
                            ...state.messages.filter(msg => msg.type !== 'system' && (msg as any).role !== 'system')
                        ]
                    };
                }
            });

            // Middleware 3: Tool tracking
            const toolTrackingMiddleware = createMiddleware({
                name: 'ToolTracking',
                afterModel: async (state) => {
                    const lastMessage = state.messages[state.messages.length - 1];
                    if (lastMessage instanceof AIMessage && lastMessage.tool_calls?.length) {
                        lastMessage.tool_calls.forEach((tc) => {
                            if (!toolsUsed.includes(tc.name)) {
                                toolsUsed.push(tc.name);
                            }
                        });
                    }
                    return undefined;
                }
            });

            this.logger.debug(`Tools configured: ${alwaysIncludeTools.join(', ')}`);
            this.logger.debug(`Tools used so far: ${JSON.stringify(toolsUsed)}`);

            // Tool error handling middleware
            const toolErrorMiddleware = createMiddleware({
                name: 'ToolErrorHandler',
                wrapToolCall: async (toolRequest, handler) => {
                    try {
                        return await handler(toolRequest);
                    } catch (error: any) {
                        this.logger.error(`Tool error in ${toolRequest.toolCall.name}:`, error);
                        return new ToolMessage({
                            content: `Tool error: ${error.message || 'An error occurred'}. Please try a different approach.`,
                            tool_call_id: toolRequest.toolCall.id!,
                        });
                    }
                },
            });

            // Fallback model instance
            const fallbackModel = new ChatOpenAI({
                model: "gpt-4o",
                apiKey: process.env.OPENAI_API_KEY
            });

            // Custom model fallback middleware
            const customModelFallbackMiddleware = createMiddleware({
                name: 'CustomModelFallback',
                wrapModelCall: async (request, handler) => {
                    const messages = request.messages || [];

                    // Separate system messages from others
                    const systemMessages = messages.filter(
                        (msg: any) => msg.type === 'system' || msg.role === 'system'
                    );
                    const otherMessages = messages.filter(
                        (msg: any) => msg.type !== 'system' && msg.role !== 'system'
                    );

                    let finalMessages = [...otherMessages];

                    // Merge multiple system messages into one if present
                    if (systemMessages.length > 0) {
                        const mergedContent = systemMessages
                            .map((msg: any) => msg.content)
                            .join('\n\n');

                        const mergedSystemMessage = new SystemMessage(mergedContent);
                        finalMessages = [mergedSystemMessage, ...otherMessages];
                    }

                    // Create a new request with the single merged system message
                    let newRequest;
                    if (typeof (request as any).override === 'function') {
                        newRequest = (request as any).override({ messages: finalMessages });
                    } else {
                        newRequest = { ...request, messages: finalMessages };
                    }

                    try {
                        console.log('--- DEBUG: Messages passed to model (Merged System) ---');
                        finalMessages.forEach((msg, idx) => {
                            console.log(`[${idx}] Type: ${msg.type}, Role: ${(msg as any).role || 'N/A'}, Content Preview: ${msg.content.slice(0, 50)}...`);
                        });
                        console.log('---------------------------------------');

                        return await handler(newRequest);
                    } catch (error: any) {
                        console.log('error customModelFallbackMiddleware')
                        console.log(error);
                        console.log('error customModelFallbackMiddleware')
                        // this.logger.warn(`Primary model failed: ${error.message}. Trying fallback...`);
                        // try {
                        //     return await handler({ ...newRequest, model: fallbackModel });
                        // } catch (fallbackError: any) {
                        //     this.logger.error(`Fallback model also failed: ${fallbackError.message}`);
                        //     throw error;
                        // }
                        throw error;

                    }
                },
            });

            // Create agent with enhanced structured output
            const agent = createAgent({
                model: llm,
                tools,
                checkpointer: this.checkpointer,
                responseFormat: toolStrategy(KnowledgeResponseSchema),
                middleware: [
                    modelCallLimitMiddleware({
                        runLimit: 10,
                        exitBehavior: 'end',
                    }),
                    forceToolMiddleware,
                    summarizationMiddleware({
                        model: llm,
                        trigger: { tokens: 7000 },
                        keep: { messages: 6 },
                    }),
                    ...(alwaysIncludeTools.length > 0 ? [
                        llmToolSelectorMiddleware({
                            model: llm,
                            maxTools: 1,
                            alwaysInclude: alwaysIncludeTools,
                        })
                    ] : []),
                    toolErrorMiddleware,
                    toolTrackingMiddleware,
                    contextMiddleware,
                    customModelFallbackMiddleware,
                ]
            });

            // Execute agent
            const activeSessionId = sessionId || uuidv4();
            console.log('Active session ID:', activeSessionId);
            const threadConfig = {
                configurable: { thread_id: `${projectId}-${activeSessionId}` }
            };

            const inputs = {
                messages: [new HumanMessage({ id: uuidv4(), content: question })]
            };

            let finalState: any = null;
            try {
                for await (const step of await agent.stream(inputs, threadConfig)) {
                    finalState = step;
                }
            } catch (streamError: any) {
                this.logger.error('Agent streaming error:', streamError);
                if (streamError.message?.includes('quota') ||
                    streamError.message?.includes('insufficient_quota') ||
                    streamError.message?.includes('rate_limit')) {
                    return {
                        answer: JSON.stringify({
                            type: 'error',
                            message: 'API quota exceeded. Please check your credits or try again later.'
                        }),
                        toolsUsed,
                        sessionId: activeSessionId
                    };
                }
                throw streamError;
            }


            console.log('Final agent state:', finalState);

            // Extract structured response
            const lastStepKey = Object.keys(finalState).pop();
            const lastStep = lastStepKey ? finalState[lastStepKey] : null;

            let answer: string;

            if (lastStep?.structuredResponse) {
                // Use the structured output directly

                answer = JSON.stringify(lastStep.structuredResponse);
                console.log('structured res', answer);

            } else if (lastStep) {
                // Fallback to parsing content if structured response is missing
                const messages = lastStep?.messages || [];
                const aiMessages = messages.filter(
                    (msg: any) => msg.type === 'ai' && (!msg.tool_calls || msg.tool_calls.length === 0)
                );
                const lastAIMessage = aiMessages[aiMessages.length - 1];
                let content = lastAIMessage?.content || '{}';

                if (typeof content === 'string') {
                    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
                }
                answer = content;
            } else {
                answer = JSON.stringify({
                    type: 'error',
                    message: 'No response generated from the agent.'
                });
            }

            this.logger.log(`Query completed. Tools used: ${toolsUsed.join(', ')}`);

            return {
                answer,
                toolsUsed,
                sessionId: activeSessionId
            };
        } catch (error) {
            this.logger.error('Query error:', error.stack);
            return {
                answer: JSON.stringify({
                    type: 'error',
                    message: 'An error occurred while processing your request.'
                }),
                toolsUsed: [],
                sessionId: request.sessionId || uuidv4()
            };
        }
    }
}