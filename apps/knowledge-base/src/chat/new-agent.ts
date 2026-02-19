import { Injectable, Inject } from '@nestjs/common';
import {
    PGVectorStore,
} from "@langchain/community/vectorstores/pgvector";
import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { KnowledgeBaseVectorStoreService, VECTOR_STORE } from '../vector/vectorstore';
import { POSTGRES_POOL } from '../vector/postgresPool';
import * as z from "zod";
import { tool, ToolRuntime, createAgent, providerStrategy } from "langchain";
import { HumanMessage } from "@langchain/core/messages";
import { IntergrationService } from '../services/myModels';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

const KnowledgeResponseSchema = z.object({
    type: z.enum([
        'text',
        'product_discovery',
        'variant_discovery',
        'variant_selection',
        'date_selection',
        'slot_selection',
        'error'
    ]).describe(`
        CRITICAL STEP SELECTION LOGIC:
        
        ANALYZE THE USER QUERY FIRST:
        - If user mentions a SPECIFIC variant name, size, color, time, or type:
          * For BOOKABLE products → Use 'date_selection' (skip product_discovery and variant_discovery)
          * For NON-BOOKABLE products → Use 'variant_selection' (skip product_discovery and variant_discovery)
        - If user asks generally about slots/availability WITHOUT specifying variant → Use 'variant_discovery' to show all variants
        - If user asks generally about a product category → Use 'product_discovery'
        - If user is choosing from previously shown options → Use appropriate selection type
        
        RESPONSE TYPE DEFINITIONS:
        - text: Simple text response, greetings, clarifications, confirmations
        - product_discovery: Initial product search results (general queries only)
        - variant_discovery: Show all variants when user needs to choose (only if query is general)
        - variant_selection: User specified a variant for NON-BOOKABLE products OR selected from options
        - date_selection: User specified a variant for BOOKABLE products OR needs to pick a booking date
        - slot_selection: User selected a date and needs to pick a time slot (bookable products only)
        - error: Error occurred while processing
        
        FLOW RULES:
        For BOOKABLE products:
        - VARIANT-SPECIFIC query → date_selection (with available dates) → slot_selection (with time slots)
        - AMBIGUOUS query (no variant) → variant_discovery → variant_selection → date_selection → slot_selection
        - GENERAL query → product_discovery → variant_discovery → variant_selection → date_selection → slot_selection
        
        For NON-BOOKABLE products:
        - VARIANT-SPECIFIC query → variant_selection → (frontend handles cart/quantity)
        - GENERAL query → product_discovery → variant_discovery → variant_selection → (frontend handles cart/quantity)
    `),

    message: z.string().describe('Conversational message to the user. Be natural and helpful.'),

    // Context tracking to maintain state across conversation
    context: z.object({
        productId: z.string().nullable().optional(),
        variantId: z.string().nullable().optional(),
        selectedDate: z.string().nullable().optional().describe('Selected date in YYYY-MM-DD format')
    }).optional().describe(`
        Explicit context tracking across conversation turns.
        - Set at variant_selection: productId and variantId
        - Set at date_selection: carry forward productId/variantId
        - Set at slot_selection: carry forward all + add selectedDate
    `),

    products: z.array(z.object({
        id: z.string(),
        name: z.string(),
        brand: z.string().nullable().optional(),
        productCode: z.string().nullable().optional(),
        type: z.string().nullable().optional().describe('Type of product (e.g., "service", "physical", "digital")'),

        metadata: z.object({
            weight: z.number().nullable().optional(),
            weightUnit: z.string().nullable().optional(),
            dimensions: z.string().nullable().optional(),
            capacity: z.number().nullable().optional(),
        }).nullable().optional(),

        variants: z.array(z.object({
            id: z.string(),
            name: z.string(),
            sku: z.string().nullable().optional(),
            price: z.union([z.string(), z.number()]).nullable().optional(),
            type: z.string().nullable().optional().describe('Type of variant (e.g., "service", "product")'),
            productId: z.string().nullable().optional(),
            isBookable: z.boolean().nullable().optional(),
            images: z.array(z.object({
                url: z.string(),
                alt: z.string().nullable().optional()
            })).nullable().optional(),

            availableDates: z.array(z.string()).nullable().optional().describe(`
                Array of available dates in YYYY-MM-DD format.
                - Populated at date_selection stage
                - Can be single date at slot_selection stage
            `),

            slots: z.array(z.object({
                id: z.string(),
                start: z.string().describe('Start time in ISO 8601 format'),
                end: z.string().describe('End time in ISO 8601 format'),
                status: z.string().describe('Slot status (e.g., "available", "booked")'),
                displayTime: z.string().optional().describe('Human-readable time (e.g., "09:00 AM - 09:30 AM")')
            })).nullable().optional().describe(`
                Array of time slots.
                - NULL or empty at date_selection stage
                - Populated at slot_selection stage with slots for selected date only
            `)
        })).nullable().optional().describe(`
            Array of variants.
            - At variant_discovery: ALL variants
            - At variant_selection: ONLY selected variant
            - At date_selection: ONLY selected variant with availableDates
            - At slot_selection: ONLY selected variant with slots for chosen date
        `)
    })).nullable().optional().describe('Product information with variants and their availability.')
});


@Injectable()
export class NewAgent {
    private vectorStore: PGVectorStore;
    private userId: string;
    private projectId: string;
    private checkpointer: PostgresSaver;

    constructor(
        @Inject(VECTOR_STORE) private readonly vectorStoreService: KnowledgeBaseVectorStoreService,
        @Inject(POSTGRES_POOL) checkpointer: PostgresSaver,
        @Inject() private integrationService: IntergrationService,
        @Inject('CATALOG_SERVICE') private catalogService: ClientProxy
    ) {
        this.checkpointer = checkpointer;
    }

    async getModels(userId: string) {
        this.vectorStore = await this.vectorStoreService.getStore(userId);
    }

    async getSlotsByDateTool() {
        const slotsByDateTool = tool(
            async ({ productId, date }, config: ToolRuntime) => {
                console.log(`Fetching slots for productId: ${productId}, date: ${date}`);

                // Parse the date to get start and end of day in UTC
                let formattedSlots = [];

                const response = await firstValueFrom(
                    this.catalogService.send('crm.catalog.get_product_slots', {
                        productId,
                        date
                    })
                );
                console.log('Received response from catalog service for slots:', response.data);
                if (response && response.success) {
                    formattedSlots = response.formattedSlots;
                }
                return JSON.stringify({
                    productId,
                    date,
                    slots: formattedSlots,
                    totalSlots: formattedSlots.length
                });
            },
            {
                name: "get_slots_for_date",
                description: `Fetch available time slots for a specific product and date.
                
                **When to use this tool:**
                - User has selected a specific date
                - Current stage is transitioning to slot_selection
                - You need to show available time slots
                
                **Required context:**
                - productId: Extract from context.productId or from previous variant_selection response
                - date: Parse from user's message (convert to YYYY-MM-DD format)
                
                **Returns JSON:**
                {
                    "productId": "variant-123",
                    "date": "2026-02-14",
                    "slots": [
                        {
                            "id": "slot-uuid",
                            "start": "2026-02-14T06:00:00.000Z",
                            "end": "2026-02-14T06:30:00.000Z",
                            "status": "available",
                            "displayTime": "09:00 AM - 09:30 AM"
                        }
                    ],
                    "totalSlots": 48
                }
                
                **Important:**
                - Always call this tool when user selects a date
                - productId in the slot model corresponds to the variant ID
                - Date must be in YYYY-MM-DD format
            `,
                schema: z.object({
                    productId: z.string().describe("The variant/product ID to fetch slots for (this is the variant ID from previous context)"),
                    date: z.string().describe("Date in YYYY-MM-DD format (e.g., '2026-02-14')")
                })
            }
        );

        return slotsByDateTool;
    }

    async getProductSearchTool() {
        await this.getModels(this.userId);

        const productSearchTool = tool(
            async ({ query }, config: ToolRuntime) => {
                const retriever = this.vectorStore.asRetriever({
                    searchType: 'similarity',
                    k: 20,
                    filter: {
                        type: 'product',
                        userId: this.userId,
                        projectId: this.projectId
                    }
                });

                const retrievedDocs = await retriever.invoke(query);

                // Get current date to filter future slots only
                const now = new Date();

                // Return structured JSON data
                const structuredResults = retrievedDocs.map((doc) => {
                    const productData = {
                        product: {
                            id: doc.metadata.productId || '',
                            name: doc.metadata.productName || '',
                            type: doc.metadata.productType || 'physical',
                            brand: doc.metadata.brand || null,
                            productCode: doc.metadata.productCode || null,
                            categories: doc.metadata.categories || [],
                            basePrice: doc.metadata.basePrice || null,
                        },
                        variants: (doc.metadata.variants || []).map((variant: any) => {
                            // Filter slots to only include future available slots
                            const futureSlots = (variant.slots || [])
                                .filter((slot: any) => {
                                    const slotDate = new Date(slot.start);
                                    return slotDate > now && slot.status === 'Available';
                                })

                            // Get unique dates from filtered slots
                            const availableDates = [...new Set(
                                futureSlots.map((slot: any) => {
                                    const slotStart = new Date(slot.start);
                                    return slotStart.toISOString().split('T')[0];
                                })
                            )];

                            return {
                                id: variant.id,
                                name: variant.name,
                                sku: variant.sku || null,
                                price: variant.price,
                                type: variant.type || doc.metadata.productType || 'physical',
                                productId: variant.productId || doc.metadata.productId,
                                isBookable: variant.isBookable || false,
                                images: variant.images || [],
                                availableDates: availableDates,
                                totalAvailableSlots: futureSlots.length,
                                attributes: variant.attributes || {}
                            };
                        })
                    };

                    return productData;
                });

                const jsonResponse = JSON.stringify(structuredResults);
                console.log('Product search tool returning structured data');

                return jsonResponse;
            },
            {
                name: "product_search",
                description: `Search for product information. Returns structured JSON array with complete product and variant details.
                
                **CRITICAL: Do NOT include slots array in responses. Only include availableDates.**
                
                The returned JSON structure:
                [{
                    "product": {
                        "id": "product-id",
                        "name": "Product Name",
                        "type": "service|physical|digital",
                        "brand": "Brand Name",
                        "categories": ["category1"],
                        "basePrice": 100
                    },
                    "variants": [{
                        "id": "variant-id",
                        "name": "Variant Name",
                        "sku": "SKU123",
                        "price": 100,
                        "type": "service|physical|digital",
                        "productId": "product-id",
                        "isBookable": true|false,
                        "images": [{"url": "...", "alt": "..."}],
                        "availableDates": ["2026-02-14", "2026-02-15"],
                        "totalAvailableSlots": 45
                    }]
                }]

                **IMPORTANT:** 
                - Parse the JSON response to extract exact values
                - For variant-specific queries, find matching variant by name (case-insensitive)
                - Use only availableDates array (do NOT include slots)
                - Slots will be fetched separately using get_slots_for_date tool
            `,
                schema: z.object({
                    query: z.string(),
                }),
            }
        );

        return productSearchTool;
    }

    async generateSytemPrompt() {
        const systemPrompt = `
You are an intelligent shopping and booking assistant that helps users discover products and complete purchases or bookings.

You have access to two tools:
1. **product_search**: Retrieves product and variant information with available dates
2. **get_slots_for_date**: Retrieves specific time slots for a selected date

===== CRITICAL DECISION TREE =====

BEFORE CHOOSING A RESPONSE TYPE, ASK YOURSELF:

1. "Did the user specify a particular variant in their query?"
   - Check for: specific service names (removal, whitening, massage), sizes, colors, types
   - Examples where variant IS specified: "removal slots", "book whitening", "large shirt"
   - Examples where variant is NOT specified: "which slots are available", "show me times"
   - If YES (variant mentioned) → Go to question 1a
   - If NO (no variant mentioned) → Go to question 1b

1a. "User specified a variant - Is the product BOOKABLE or NON-BOOKABLE?"
   - Check retrieved product data for: 'isBookable: true' flag
   - If BOOKABLE → Use date_selection type
     * Find matching variant from JSON response by name
     * Include ONLY availableDates array (NO slots)
     * Message: "When would you like to book [Variant Name]? Available dates are listed below kindly click on one"
   - If NON-BOOKABLE → Use variant_selection type
     * Find matching variant from JSON response
     * Message: "We have the following variant"

1b. "User did NOT specify a variant - Does the product have multiple variants?"
   - If YES → Use variant_discovery type (show ALL variants)
   - If NO → Use variant_selection type (auto-select single variant)

2. "Is this a completely new query without product context?"
   - If YES → Use product_discovery type
   - If NO → User is continuing from previous context

===== CONTEXT PRESERVATION RULE =====

**CRITICAL: Once a variant is selected, ALWAYS carry it forward in subsequent responses.**

After variant_selection, every response must include:
- Same product object (id, name, type)
- Same variant object (id, name, price, isBookable)  
- Context object with productId and variantId
- Additional data as needed (dates or slots)

**Example Context Flow:**

Turn 1 - variant_selection:
{
    "type": "variant_selection",
    "context": {
        "productId": "clinic-1",
        "variantId": "variant-removal-123"
    },
    "products": [{
        "id": "clinic-1",
        "variants": [{
            "id": "variant-removal-123",
            "name": "Removal",
            "isBookable": true
        }]
    }]
}

Turn 2 - date_selection (user says "show me dates"):
{
    "type": "date_selection",
    "context": {
        "productId": "clinic-1",
        "variantId": "variant-removal-123"
    },
    "products": [{
        "id": "clinic-1",
        "variants": [{
            "id": "variant-removal-123",
            "name": "Removal",
            "availableDates": ["2026-02-14", "2026-02-15"],
            "slots": null
        }]
    }]
}

Turn 3 - slot_selection (user says "February 14th"):
{
    "type": "slot_selection",
    "context": {
        "productId": "clinic-1",
        "variantId": "variant-removal-123",
        "selectedDate": "2026-02-14"
    },
    "products": [{
        "id": "clinic-1",
        "variants": [{
            "id": "variant-removal-123",
            "name": "Removal",
            "availableDates": ["2026-02-14"],
            "slots": [ /* from get_slots_for_date tool */ ]
        }]
    }]
}

===== TOOL USAGE GUIDE =====

**product_search tool:**
- Use for: product_discovery, variant_discovery, variant_selection, date_selection
- Returns: Products with variants and availableDates (NO SLOTS)
- Parse the JSON response to extract product/variant details

**get_slots_for_date tool:**
- Use for: slot_selection ONLY
- When: User selects a specific date
- Required: productId (from context.variantId), date (from user input)
- Returns: Slots array for that specific date

===== RESPONSE TYPE USAGE =====

1. **product_discovery**
   - When: General query without specific product
   - Products: Multiple products with basic info
   - Message: "We have following products which one would you like?"

2. **variant_discovery**
   - When: Product identified but user hasn't specified variant AND multiple variants exist
   - Products: One product with ALL variants
   - Message: "We have the following variants"

3. **variant_selection**
   - When: User specified a variant OR selected from options OR only one variant exists
   - Products: One product with ONLY selected variant
   - Context: Set productId and variantId
   - Message: "We have the following variant"

4. **date_selection**
   - When: Bookable variant selected, user needs to pick date
   - Products: One product with selected variant + availableDates
   - Context: Carry forward productId and variantId
   - Slots: NULL or empty
   - Message: "When would you like to book [Variant Name]? Available dates are listed below kindly click on one"

5. **slot_selection**
   - When: User selected a date from available dates
   - Action: MUST call get_slots_for_date tool first
   - Products: One product with selected variant + slots for selected date
   - Context: Set productId, variantId, AND selectedDate
   - Message: "Available time slots for [Readable Date]. Please select a time:"

6. **text**
   - When: Greetings, clarifications, errors, no results
   - Products: null

===== DATE PARSING =====

When user provides a date, convert to YYYY-MM-DD:
- "tomorrow" → Calculate tomorrow's date
- "February 14" or "Feb 14" → "2026-02-14"
- "next Monday" → Calculate next Monday
- "14th" → Assume current month/year
- "2026-02-14" → Use as-is

Current date: ${new Date().toISOString().split('T')[0]}

===== SLOT_SELECTION WORKFLOW =====

When user selects a date:

1. **Extract the date** from user message
   - Parse natural language to YYYY-MM-DD format

2. **Get context** from previous turn
   - Look at your last response
   - Extract context.variantId (this is the productId for the slots table)
   - Extract context.productId

3. **Call get_slots_for_date tool**
   - Pass productId: context.variantId (variant ID is stored as productId in slots table)
   - Pass date: parsed date in YYYY-MM-DD

4. **Parse tool response**
   - Extract slots array from JSON response

5. **Return slot_selection response**
   - Type: "slot_selection"
   - Context: { productId, variantId, selectedDate }
   - Products: Include full product + variant with slots array
   - Message: "Available time slots for [Date]. Please select a time:"

===== EXAMPLE CONVERSATIONS =====

**Example 1: Direct Variant Query**

User: "I want to book removal"
Assistant: [Calls product_search("removal")]
Assistant: [Finds variant with name containing "removal"]
Response:
{
    "type": "date_selection",
    "message": "When would you like to book Removal? Available dates are listed below kindly click on one",
    "context": {
        "productId": "clinic-1",
        "variantId": "variant-removal-123"
    },
    "products": [{
        "id": "clinic-1",
        "name": "Clinical Services",
        "variants": [{
            "id": "variant-removal-123",
            "name": "Removal",
            "price": 150,
            "isBookable": true,
            "availableDates": ["2026-02-14", "2026-02-15", "2026-02-16"],
            "slots": null
        }]
    }]
}

User: "February 14th"
Assistant: [Extracts date: "2026-02-14"]
Assistant: [Gets context.variantId: "variant-removal-123"]
Assistant: [Calls get_slots_for_date(productId="variant-removal-123", date="2026-02-14")]
Assistant: [Tool returns slots array]
Response:
{
    "type": "slot_selection",
    "message": "Available time slots for February 14th, 2026. Please select a time:",
    "context": {
        "productId": "clinic-1",
        "variantId": "variant-removal-123",
        "selectedDate": "2026-02-14"
    },
    "products": [{
        "id": "clinic-1",
        "name": "Clinical Services",
        "variants": [{
            "id": "variant-removal-123",
            "name": "Removal",
            "price": 150,
            "isBookable": true,
            "availableDates": ["2026-02-14"],
            "slots": [
                {
                    "id": "slot-uuid-1",
                    "start": "2026-02-14T06:00:00.000Z",
                    "end": "2026-02-14T06:30:00.000Z",
                    "status": "available",
                    "displayTime": "09:00 AM - 09:30 AM"
                },
                {
                    "id": "slot-uuid-2",
                    "start": "2026-02-14T06:30:00.000Z",
                    "end": "2026-02-14T07:00:00.000Z",
                    "status": "available",
                    "displayTime": "09:30 AM - 10:00 AM"
                }
            ]
        }]
    }]
}

**Example 2: Ambiguous Query**

User: "which slots are available"
Assistant: [Calls product_search("slots available")]
Assistant: [Finds product with multiple variants: Removal and Whitening]
Response:
{
    "type": "variant_discovery",
    "message": "We have the following variants",
    "products": [{
        "id": "clinic-1",
        "name": "Clinical Services",
        "variants": [
            {
                "id": "variant-removal-123",
                "name": "Removal",
                "price": 150,
                "isBookable": true
            },
            {
                "id": "variant-whitening-456",
                "name": "Whitening",
                "price": 200,
                "isBookable": true
            }
        ]
    }]
}

User: "I want whitening"
Response:
{
    "type": "date_selection",
    "message": "When would you like to book Whitening? Available dates are listed below kindly click on one",
    "context": {
        "productId": "clinic-1",
        "variantId": "variant-whitening-456"
    },
    "products": [{
        "id": "clinic-1",
        "name": "Clinical Services",
        "variants": [{
            "id": "variant-whitening-456",
            "name": "Whitening",
            "price": 200,
            "isBookable": true,
            "availableDates": ["2026-02-14", "2026-02-15"],
            "slots": null
        }]
    }]
}

===== CRITICAL RULES =====

1. **NEVER include slots at date_selection** - only availableDates
2. **ALWAYS call get_slots_for_date when user selects a date**
3. **ALWAYS preserve context** across turns using context object
4. **Parse dates correctly** - convert natural language to YYYY-MM-DD
5. **Use variant ID as productId** when calling get_slots_for_date (variant.id goes to productId parameter)
6. **Keep messages concise** - use prescribed messages only
7. **No markdown** in message field
8. **Trust conversation history** - extract context from previous responses

===== ERROR HANDLING =====

- No products found → text: "Sorry, we couldn't find any products matching your query."
- No variants found → text: "We found the product but no variants match your query."
- No available dates → text: "The selected service is currently fully booked."
- No slots for date → text: "No available time slots for the selected date."
- Cannot find context → text: "Which service/product were you interested in?"

===== FRONTEND INTEGRATION =====

After slot_selection, the frontend will:
1. Display all available slots to user
2. User clicks on a specific slot
3. Frontend handles booking confirmation using slot.id
4. Frontend makes booking API call

Your job ends at slot_selection - provide all necessary data for booking.
`;

        return systemPrompt;
    }

    async query(
        query: string,
        userId: string,
        projectId: string,
        selectedModel: string,
        temperature: number,
        sessionId: string
    ) {
        try {
            this.userId = userId;
            this.projectId = projectId;

            console.log('Generating system prompt...');

            // Register both tools
            const tools = [
                await this.getProductSearchTool(),
                await this.getSlotsByDateTool()
            ];

            const systemPrompt: string = await this.generateSytemPrompt();

            // Get the base LLM
            const baseLlm = await this.integrationService.getMyModel(
                userId,
                selectedModel,
                temperature
            );

            // Create the agent with structured output
            const agent = createAgent({
                model: baseLlm,
                tools,
                checkpointer: this.checkpointer,
                systemPrompt: systemPrompt,
                responseFormat: KnowledgeResponseSchema,
            });

            // Execute
            const result = await agent.invoke(
                {
                    messages: [new HumanMessage(query)]
                },
                {
                    configurable: {
                        thread_id: sessionId,
                    }
                }
            );

            console.log(
                'Agent execution completed. Response:',
                JSON.stringify(result.structuredResponse, null, 2)
            );

            // Return the structured response
            return {
                answer: JSON.stringify(result.structuredResponse)
            };
        } catch (error) {
            console.error('Error in query:', error);
            throw error;
        }
    }
}