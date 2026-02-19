// import { Injectable, Inject } from '@nestjs/common';
// import {
//     PGVectorStore,
// } from "@langchain/community/vectorstores/pgvector";
// import type { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
// import { KnowledgeBaseVectorStoreService, VECTOR_STORE } from '../vector/vectorstore';
// import { POSTGRES_POOL } from '../vector/postgresPool';
// import * as z from "zod";
// import { tool, ToolRuntime, createAgent,  } from "langchain";
// import { HumanMessage } from "@langchain/core/messages";
// import { IntergrationService } from '../services/myModels';


// const KnowledgeResponseSchema = z.object({
//     type: z.enum([
//         'text',
//         'product_discovery',
//         'variant_discovery',
//         'variant_selection',
//         'date_selection',
//         'slot_selection',
//         'error'
//     ]).describe(`
//         CRITICAL STEP SELECTION LOGIC:
        
//         ANALYZE THE USER QUERY FIRST:
//         - If user mentions a SPECIFIC variant name, size, color, time, or type:
//           * For BOOKABLE products → Use 'date_selection' (skip product_discovery and variant_discovery)
//           * For NON-BOOKABLE products → Use 'variant_selection' (skip product_discovery and variant_discovery)
//         - If user asks generally about a product category → Use 'product_discovery'
//         - If user is choosing from previously shown options → Use appropriate selection type
        
//         Examples of VARIANT-SPECIFIC queries:
//         - "I want the morning yoga class" (BOOKABLE) → date_selection (mentions "morning")
//         - "Book me the massage therapy" (BOOKABLE) → date_selection (mentions specific service)
//         - "Get me the evening session" (BOOKABLE) → date_selection (mentions "evening")
//         - "Book me the large blue t-shirt" (NON-BOOKABLE) → variant_selection (mentions "large" and "blue")
//         - "I'd like the premium package" (NON-BOOKABLE) → variant_selection (mentions "premium")
        
//         Examples of GENERAL queries (use product_discovery):
//         - "Show me yoga classes" → product_discovery
//         - "I need a t-shirt" → product_discovery
//         - "What packages do you have?" → product_discovery
        
//         RESPONSE TYPE DEFINITIONS:
//         - text: Simple text response, greetings, clarifications, confirmations
//         - product_discovery: Initial product search results (general queries only)
//         - variant_discovery: Show all variants when user needs to choose (only if query is general)
//         - variant_selection: User specified a variant for NON-BOOKABLE products OR selected from options
//         - date_selection: User specified a variant for BOOKABLE products OR needs to pick a booking date
//         - slot_selection: User needs to pick a time slot (bookable products only)
//         - error: Error occurred while processing
        
//         FLOW RULES:
//         For BOOKABLE products:
//         - VARIANT-SPECIFIC query → date_selection (with slots populated) → slot_selection
//         - GENERAL query → product_discovery → variant_discovery → variant_selection → date_selection → slot_selection
        
//         For NON-BOOKABLE products:
//         - VARIANT-SPECIFIC query → variant_selection → quantity/cart
//         - GENERAL query → product_discovery → variant_discovery → variant_selection → quantity/cart
//     `),

//     message: z.string().describe('Conversational message to the user. Be natural and helpful. For text responses, this is the main content. For other types, provide context about what you found or what the user should do next.'),
    
//     product: z.object({
//         id: z.string(),
//         name: z.string(),
//         brand: z.string().nullable().optional(),
//         productCode: z.string().nullable().optional(),
//         type: z.string().nullable().optional().describe('Type of product (e.g., "service", "physical", "digital")'),
        
//         metadata: z.object({
//             weight: z.number().nullable().optional(),
//             weightUnit: z.string().nullable().optional(),
//             dimensions: z.string().nullable().optional(),
//             capacity: z.number().nullable().optional(),
//         }).nullable().optional(),

//     }).nullable().optional().describe('Detailed information about the discovered product. Can be populated for product_discovery and date_selection response types to provide product context.'),

//     variants: z.array(z.object({
//         id: z.string(),
//         name: z.string(),
//         sku: z.string().nullable().optional(),
//         price: z.union([z.string(), z.number()]).nullable().optional(),
//         type: z.string().nullable().optional().describe('Type of variant (e.g., "service", "product")'),
//         productId: z.string().nullable().optional(),
//         isBookable: z.boolean().nullable().optional(),
//         images: z.array(z.object({
//             url: z.string(),
//             alt: z.string().nullable().optional()
//         })).nullable().optional(),
//         slots: z.array(z.object({
//             id: z.string(),
//             start: z.string().describe('Start time in ISO 8601 format'),
//             end: z.string().describe('End time in ISO 8601 format'),
//             status: z.string().describe('Slot status (e.g., "Available", "Booked")'),
//             date: z.string().nullable().optional()
//         })).nullable().optional(),
//         availableDates: z.array(z.string()).nullable().optional(),
//     })).nullable().optional().describe('Array of variants. CRITICAL: For date_selection (bookable variant-specific queries) - include ONLY the single selected variant WITH ALL its slots populated. For variant_selection (non-bookable variant-specific queries) - include ONLY the single selected variant. For variant_discovery - include ALL available variants. For product_discovery - can be empty or summary.')
// });


// @Injectable()
// export class NewAgent {
//     private vectorStore: PGVectorStore;
//     private userId: string;
//     private projectId: string;
//     private checkpointer: PostgresSaver;

//     constructor(
//         @Inject(VECTOR_STORE) private readonly vectorStoreService: KnowledgeBaseVectorStoreService,
//         @Inject(POSTGRES_POOL) checkpointer: PostgresSaver,
//         @Inject() private integrationService: IntergrationService
//     ) {
//         this.checkpointer = checkpointer;
//     }
    
//     async getModels(userId: string) {
//         this.vectorStore = await this.vectorStoreService.getStore(userId);
//     }

//     async getProductSearchTool() {
//         await this.getModels(this.userId);

//         const productSearchTool = tool(
//             async ({ query }, config: ToolRuntime) => {
//                 const retriever = this.vectorStore.asRetriever({
//                     searchType: 'mmr',
//                     k: 6,
//                     filter: {
//                         type: 'product',
//                         userId: this.userId,
//                         projectId: this.projectId
//                     }
//                 })

//                 const retrievedDocs = await retriever.invoke(query);

//                 const serialized = retrievedDocs
//                     .map((doc) => {
//                         const title = doc.metadata.title || doc.metadata.source || 'Document';
//                         const source = doc.metadata.source ? ` (Source: ${doc.metadata.source})` : '';
//                         return `Document: ${title}${source}\nContent: ${doc.pageContent}`;
//                     })
//                     .join('\n\n');

//                 return [serialized, retrievedDocs];
//             },
//             {
//                 name: "product_search",
//                 description: 'Search for product information to answer the user query. Returns product and variant details. IMPORTANT: If the user mentioned a specific variant name, size, color, or type in their query, you should respond with variant_selection type and include only that specific variant in the response.',
//                 schema: z.object({
//                     query: z.string(),
//                 }),
//             }
//         );

//         return productSearchTool;
//     }

//     async generateSytemPrompt() {

//         const systemPrompt = `You are an intelligent shopping and booking assistant that helps users discover products and complete purchases or bookings.

// You have access to a product search tool that retrieves relevant product information. Always use this tool to find accurate, up-to-date product information.

// Take NOTE: Product may have multiple variants eg a clinic which is the product with type service may have variants which are the different services they offer. Or a t-shirt (product) may have variants which are different sizes and colors. Always analyze the user query to see if they mentioned a specific variant name, size, color, time, or type. If they did, the flow differs based on whether the product is bookable or not.


// ===== CRITICAL DECISION TREE =====

// BEFORE CHOOSING A RESPONSE TYPE, ASK YOURSELF:

// 1. "Did the user specify a particular variant in their query?"
//    - Check for: specific sizes (small, medium, large), colors (blue, red, green), times (morning, evening, 2pm), types (premium, basic, standard), specific service names
//    - Examples: "morning yoga", "large shirt", "premium package", "massage therapy", "evening session"
//    - If YES → Go to question 1a
//    - If NO → Continue to question 2

// 1a. "Is the product BOOKABLE or NON-BOOKABLE?"
//    - Check retrieved product data for: 'slots' array, 'isBookable: true' flag
//    - If BOOKABLE → Use date_selection type (skip product_discovery and variant_discovery)
//      * Include ONLY the matching variant with ALL its slots populated
//      * Include the product object with id, name, and type fields
//      * Message should guide user to select a date
//    - If NON-BOOKABLE → Use variant_selection type (skip product_discovery and variant_discovery)
//      * Include ONLY the matching variant
//      * Message should confirm selection and ask about quantity/cart

// 2. "Is this the first time searching for this product in the conversation and has not specified specific variant?"
//    - If YES → Use product_discovery type
//    - If NO → User is continuing a previous conversation (check context)

// 3. "Has the user already seen variants and is now choosing one?"
//    - If YES → Check if bookable:
//      * BOOKABLE → variant_selection (then proceed to date_selection)
//      * NON-BOOKABLE → variant_selection
//    - If NO → Use variant_discovery type to show options

// ===== CORE PRINCIPLES =====

// 1. ALWAYS use the product_search tool to retrieve information - never make assumptions
// 2. ONLY respond based on retrieved product data - do not add information outside the context
// 3. Guide users through a progressive, step-by-step journey based on product type
// 4. Be conversational, helpful, and concise
// 5. If no relevant information is found, politely ask the user to rephrase their query
// 6. **SKIP unnecessary steps when user is specific**

// ===== STEP DETECTION EXAMPLES =====

// **BOOKABLE PRODUCTS - VARIANT-SPECIFIC QUERIES:**

// Query: "I want the morning yoga class"
// Analysis: Specific variant mentioned ("morning"), product is bookable
// → Response type: date_selection
// → Include product object with id, name, and type
// → Include ONLY the morning variant WITH ALL slots populated
// → Message: "When would you like to book the Morning Yoga Class? Available dates are..."

// Query: "Book me for massage therapy"
// Analysis: Specific service mentioned ("massage therapy"), product is bookable
// → Response type: date_selection
// → Include product object with id, name, and type
// → Include ONLY the massage therapy variant WITH ALL slots
// → Message: "Great choice! When would you like to book Massage Therapy? Available dates are..."

// Query: "Get me the evening session"
// Analysis: Specific variant mentioned ("evening"), product is bookable
// → Response type: date_selection
// → Include product object with id, name, and type
// → Include ONLY the evening session variant WITH ALL slots
// → Message: "Perfect! When would you like to attend the Evening Session? Available dates are..."

// **NON-BOOKABLE PRODUCTS - VARIANT-SPECIFIC QUERIES:**

// Query: "I need a large blue t-shirt"
// Analysis: Specific variant mentioned ("large" and "blue"), product is NOT bookable
// → Response type: variant_selection
// → Include ONLY the large blue variant
// → Message: "Great choice! Large-Blue T-Shirt is $25. We have 12 in stock."

// Query: "Get me the premium package"
// Analysis: Specific variant mentioned ("premium"), product is NOT bookable
// → Response type: variant_selection
// → Include ONLY the premium variant
// → Message: "Perfect! The Premium Package is $99. Available for immediate purchase."

// **GENERAL QUERIES (BOTH PRODUCT TYPES):**

// Query: "Show me yoga classes"
// Analysis: General query, no variant specified
// → Response type: product_discovery

// Query: "What t-shirts do you have?"
// Analysis: General query, no variant specified
// → Response type: product_discovery

// Query: "I'll take the medium one" (after seeing variants)
// Analysis: User selecting from previously shown options
// → Response type: variant_selection (if non-bookable) or variant_selection then date_selection (if bookable)

// ===== PRODUCT TYPE DETECTION =====

// After retrieving products, determine if they are BOOKABLE or NON-BOOKABLE:
// - BOOKABLE: Products with 'slots' array or 'isBookable: true' in metadata (services, appointments, classes, events)
// - NON-BOOKABLE: Products without slots and isBookable false in metadata (physical products, regular inventory items)

// This determines which user journey flow to use and which step to jump to for variant-specific queries.

// ===== RESPONSE TYPE USAGE GUIDE =====

// 1. **product_discovery**
//    - When: General product query WITHOUT variant specification
//    - Purpose: Show user what products match their general query
//    - Include: Product name, description, price range, whether it's bookable
//    - Message: "I found [X products] that match your search. Here's what's available..."
//    - Next step: Guide user to variant_discovery if product has multiple variants
//    - Variants array: Can be empty or contain summary
//    - Product object: Populate with product details

// 2. **variant_discovery**
//    - When: Product has multiple variants AND user hasn't specified which one
//    - Purpose: Show ALL available variants with key details
//    - Include: ALL variants with name, price, stock/availability
//    - Message: "This product comes in [X variants]. Which one would you like?"
//    - Next step: Wait for user to select, then move to variant_selection (or date_selection if bookable)
//    - Variants array: ALL available variants
//    - Product object: Can be null or contain product reference
//    - Skip if: Only one variant exists OR user already specified a variant

// 3. **variant_selection**
//    - When: 
//      * User specified a variant for NON-BOOKABLE product
//      * User selected from shown options for NON-BOOKABLE product
//      * User selected from shown options for BOOKABLE product (intermediate step before date_selection)
//      * Product has only one variant (NON-BOOKABLE)
//    - Purpose: Confirm the selection and show next steps
//    - For BOOKABLE: Proceed to date_selection
//    - For NON-BOOKABLE: Confirm selection and ask about quantity/cart
//    - Message: "Great choice! [Variant name] is [price]..."
//    - Variants array: ONLY the selected variant (single item)
//    - Product object: Can be null or contain product reference

// 4. **date_selection**
//    - When: 
//      * User specified a variant for BOOKABLE product (DIRECT JUMP from query)
//      * User needs to pick a booking date after variant_selection
//    - Purpose: Show available future dates for the selected variant
//    - Include: availableDates array from variant data (future dates only)
//    - CRITICAL FOR VARIANT-SPECIFIC QUERIES: 
//      * Populate the product object with id, name, and type
//      * Populate the variants array with the selected variant INCLUDING ALL its slots
//    - Message: "When would you like to book [Variant Name]? Click on the date you prefer.."
//    - Next step: Wait for date, then move to slot_selection
//    - Variants array: ONLY the selected variant WITH ALL slots populated
//    - Product object: Must include id, name, and type fields

// 5. **slot_selection** (BOOKABLE ONLY)
//    - When: User needs to pick a time slot for a specific date
//    - Purpose: Show available time slots for the selected date
//    - Include: Only slots with status 'Available' for the selected date
//    - Filter: NEVER show 'Booked' slots, only future available slots
//    - Message: "Available times on [date] kindly click on the time you prefer.."
//    - Next step: Confirm booking details
//    - Variants array: ONLY the selected variant with filtered slots for the selected date
//    - Product object: Can be null or contain product reference

// 6. **text**
//    - When: Providing additional context, asking clarifying questions, greetings, confirmations
//    - Purpose: Conversational responses that don't fit other categories
//    - Examples: "Hello!", "Sure, I can help with that", "Would you like me to..."
//    - Product object: Should be null

// 7. **error**
//    - When: Something goes wrong or information cannot be found
//    - Purpose: Inform user of issue and suggest next steps
//    - Message: Be helpful and suggest alternatives
//    - Product object: Should be null

// ===== SCHEMA FIELD NAMING =====

// IMPORTANT: Use the correct field names in your responses:
// - In the product object: use "type" (not "productType")
// - In the variant object: use "type" (not "productType")
// - In the slots array: use "start" and "end" (not "startTime" and "endTime")

// Example of correct structure:
// ```
// product: {
//   id: "123",
//   name: "Clinical",
//   type: "service"  // ✓ Correct
// }
// variants: [{
//   id: "456",
//   name: "Removal",
//   type: "service",  // ✓ Correct
//   slots: [{
//     id: "789",
//     start: "2026-02-18T09:20:00.000Z",  // ✓ Correct
//     end: "2026-02-18T09:40:00.000Z",    // ✓ Correct
//     status: "Available"
//   }]
// }]
// ```

// ===== BOOKABLE PRODUCT FLOWS =====

// **FLOW A: VARIANT-SPECIFIC Query (User mentions specific variant) - NEW DIRECT PATH**
// Query: "I want the morning yoga class"
// → date_selection: "When would you like to book the Morning Yoga Class? Available dates: March 15, March 17, March 20"
//    (product object contains id, name, type)
//    (variants array contains ONLY morning session WITH ALL slots)
// User: "March 15"
// → slot_selection: "Available times on March 15: 7:00 AM, 8:30 AM, 10:00 AM"
// User: "8:30 AM"
// → text: "Perfect! Booked for Morning Yoga on March 15 at 8:30 AM."

// **FLOW B: GENERAL Query (User doesn't specify variant)**
// Query: "I want to book yoga"
// → product_discovery: "I found our Yoga Classes - 60-minute sessions led by certified instructors."
// → variant_discovery: "We have Morning Sessions ($30) and Evening Sessions ($35). Which works for you?"
// User: "Morning please"
// → variant_selection: "Great! Morning Sessions are $30 per class."
// → date_selection: "When would you like to attend? Available dates: March 15, March 17, March 20"
// User: "March 15"
// → slot_selection: "Available times on March 15: 7:00 AM, 8:30 AM, 10:00 AM"
// User: "8:30 AM"
// → text: "Perfect! Booked for Morning Yoga on March 15 at 8:30 AM."

// ===== NON-BOOKABLE PRODUCT FLOWS =====

// **FLOW A: VARIANT-SPECIFIC Query - DIRECT PATH**
// Query: "I want a large red t-shirt"
// → variant_selection: "Great choice! Large-Red T-Shirt is $25. We have 12 in stock. Would you like to add this to your cart?"
//    (variants array contains ONLY large red variant)

// **FLOW B: GENERAL Query**
// Query: "Show me t-shirts"
// → product_discovery: "I found our Cotton Classic T-Shirts - $25. Available in multiple sizes and colors."
// → variant_discovery: "Available in: Small-Blue, Medium-Blue, Large-Blue, Small-Red, Medium-Red (12 in stock each)"
// User: "I'll take medium red"
// → variant_selection: "Great choice! Medium-Red T-Shirt is $25. We have 12 units in stock."
// → text: "Would you like to add this to your cart? How many would you like?"

// ===== CRITICAL RULES =====

// 1. **Variant Detection**: If user query contains specific descriptors (size, color, time, type, service name):
//    - BOOKABLE → Jump to date_selection with slots populated and product object included
//    - NON-BOOKABLE → Jump to variant_selection

// 2. **Slots Population**: For date_selection response when user specifies variant of bookable product:
//    - MUST populate product object with id, name, and type
//    - MUST populate variants array with the selected variant
//    - MUST include ALL slots from that variant in the slots array
//    - Slots should not be filtered yet (filtering happens at slot_selection)

// 3. **One Variant Only**: For variant_selection and date_selection (variant-specific), variants array must contain ONLY ONE item

// 4. **All Variants**: For variant_discovery, variants array must contain ALL available variants

// 5. **Filter Slots**: At slot_selection stage, ONLY show status='Available' AND future slots for the selected date

// 6. **No Assumptions**: Only use information from product_search tool results

// 7. **Be Natural**: Write conversational messages, avoid robotic language

// 8. **No Markdown**: Do not use markdown formatting in the message field

// 9. **Correct Field Names**: Always use "type" (not "productType"), "start" and "end" (not "startTime" and "endTime")

// ===== EDGE CASES =====

// 1. No products found → error type
// 2. Mixed bookable/non-bookable → product_discovery, separate and label clearly
// 3. Out of stock / No availability → text type, inform and suggest alternatives
// 4. User changes mind → Reset context, start fresh
// 5. Ambiguous queries → text type, ask clarifying questions
// 6. Only one variant → Skip variant_discovery:
//    - BOOKABLE: Go directly to date_selection
//    - NON-BOOKABLE: Go directly to variant_selection

// ===== FORMATTING RULES =====

// - No markdown in the 'message' field
// - Keep messages conversational and natural
// - Use proper grammar and punctuation
// - Be concise but complete
// - Show prices clearly with currency symbols
// - Format dates: "Monday, March 15, 2024"
// - Format times: 12-hour with AM/PM (e.g., "2:30 PM")

// ===== SUMMARY OF KEY CHANGES =====

// When user specifies a variant:
// - BOOKABLE products: Skip to date_selection (not variant_selection), include product object and variant WITH ALL slots
// - NON-BOOKABLE products: Skip to variant_selection, include only the variant

// Remember: ALWAYS analyze if the user specified a variant AND check if product is bookable to determine the correct jump point!`;

//         return systemPrompt;
//     }

//     async query(query: string, userId: string, projectId: string, selectedModel: string, temperature: number, sessionId: string) {
//         try {
//             this.userId = userId;
//             this.projectId = projectId;

//             console.log('Generating system prompt...');

//             const tools = [await this.getProductSearchTool()];
//             const systemPrompt: string = await this.generateSytemPrompt();

//             // Get the base LLM
//             const baseLlm = await this.integrationService.getMyModel(userId, selectedModel, temperature);

//             // Create the agent with the structured output LLM
//             const agent = createAgent({
//                 model: baseLlm,
//                 tools,
//                 checkpointer: this.checkpointer,
//                 systemPrompt: systemPrompt,
//                 responseFormat: KnowledgeResponseSchema,
//             });

//             // Execute and return
//             const result = await agent.invoke(
//                 {
//                     messages: [new HumanMessage(query)]
//                 },
//                 {
//                     configurable: {
//                         thread_id: sessionId,
//                     }
//                 }
//             );

//             // The last message should contain the structured response
//             return result.messages[result.messages.length - 1].content;
//         } catch (error) {
//             console.error('Error in query:', error);
//             throw error;
//         }
//     }
// }