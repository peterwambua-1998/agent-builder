import { Injectable, Logger } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import {
    HumanMessage,
    SystemMessage,
    BaseMessage
} from '@langchain/core/messages';
import { RunnableSequence } from '@langchain/core/runnables';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { IntergrationService } from './myModel';


interface TicketAIRequest {
    ticketId: string;
    projectId: string;
    ticketContent: any;
    operation:
    | 'categorize'
    | 'sentiment_analysis'
    | 'extract_keywords'
    | 'generate_response'
    | 'determine_priority'
    | 'should_resolve'
    | 'calculate_similarity';
    context?: any;
    userId: string;
}

interface AIAnalysisResult {
    ticketId: string;
    operation: string;
    result: any;
    confidence?: number;
    processingTimeMs: number;
}

@Injectable()
export class TicketAIService {
    private readonly logger = new Logger(TicketAIService.name);
    private conversationCache: Map<string, BaseMessage[]> = new Map();
    private llm: ChatOpenAI;
    constructor(private readonly intergrationService: IntergrationService) {
        this.initializeLLM();
    }

    // /**
    //  * Initialize OpenAI LLM with LangChain
    //  */
    private initializeLLM(): void {
        this.llm = new ChatOpenAI({
            modelName: 'gpt-4o-mini',
            temperature: 0.7,
            maxTokens: 2000,
            apiKey: process.env.OPENAI_API_KEY
        });

        this.logger.log('OpenAI LLM initialized with gpt-4o-mini');
    }

    /**
     * Main method to execute AI operations
     */
    async analyzeTicket(request: TicketAIRequest): Promise<AIAnalysisResult> {
        // let llm = await this.intergrationService.getMyModel(request.userId);

        // console.log('llm', llm);

        // this.llm = llm;

        const startTime = Date.now();

        try {
            this.logger.log(
                `Analyzing ticket ${request.ticketId} - Operation: ${request.operation}`
            );

            let result: any;

            switch (request.operation) {
                case 'categorize':
                    result = await this.categorizeTicket(request.ticketContent);
                    break;
                case 'sentiment_analysis':
                    result = await this.analyzeSentiment(request.ticketContent);
                    break;
                case 'extract_keywords':
                    result = await this.extractKeywords(request.ticketContent);
                    break;
                case 'generate_response':
                    result = await this.generateResponse(
                        request.ticketContent,
                        request.context
                    );
                    break;
                case 'determine_priority':
                    result = await this.determinePriority(
                        request.ticketContent
                    );
                    break;
                case 'should_resolve':
                    result = await this.shouldResolve(request.ticketContent);
                    break;
                case 'calculate_similarity':
                    result = await this.calculateSimilarity(
                        request.ticketContent,
                        request.context
                    );
                    break;
                default:
                    throw new Error(`Unknown operation: ${request.operation}`);
            }

            const processingTimeMs = Date.now() - startTime;

            this.logger.log(
                `Ticket ${request.ticketId} analysis completed in ${processingTimeMs}ms`
            );

            return {
                ticketId: request.ticketId,
                operation: request.operation,
                result,
                processingTimeMs
            };
        } catch (error) {
            this.logger.error(
                `Error analyzing ticket ${request.ticketId}: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Calculate similarity between two tickets using LLM
     */
    private async calculateSimilarity(
        content1: string,
        content2: string
    ): Promise<{ similarity: number }> {
        const prompt = PromptTemplate.fromTemplate(
            `Compare the following two ticket descriptions and determine their similarity score from 0.0 to 1.0 (where 1.0 is identical).

Ticket 1:
{content1}

Ticket 2:
{content2}

Respond with ONLY a JSON object (no markdown, no code blocks) with this field:
- similarity: number between 0.0 and 1.0

JSON Response:`
        );

        const chain = RunnableSequence.from([
            prompt,
            this.llm,
            new StringOutputParser()
        ]);

        const response = await chain.invoke({ content1, content2 });

        try {
            const cleanedResponse = response
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();
            return JSON.parse(cleanedResponse);
        } catch (error) {
            this.logger.warn(`Failed to parse similarity response: ${response}`);
            return { similarity: 0 };
        }
    }

    /**
     * Categorize ticket using LLM
     */
    private async categorizeTicket(content: string): Promise<{
        category: string;
        subcategory?: string;
        confidence: number;
    }> {
        const ticket: string = JSON.stringify(content);

        // let llm = await this.intergrationService.getMyModel(ticket.user_id);

        const prompt = PromptTemplate.fromTemplate(
            `You are a ticket categorization expert. Analyze the following ticket and categorize it.

      Ticket Content:
      {content}

      Respond with ONLY a JSON object (no markdown, no code blocks) with these fields:
      - category: main category (e.g., "Technical Support", "Billing", "Feature Request", "Bug Report", "General Inquiry")
      - subcategory: optional specific subcategory
      - confidence: confidence level 0-1

      JSON Response:`
        );

        const chain = RunnableSequence.from([
            prompt,
            this.llm,
            new StringOutputParser()
        ]);

        const response = await chain.invoke({ content: ticket });

        try {
            // Parse JSON from response (handle potential markdown formatting)
            const cleanedResponse = response
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();

            console.log('Categorization Response:', cleanedResponse);
            return JSON.parse(cleanedResponse);
        } catch (error) {
            this.logger.warn(
                `Failed to parse categorization response: ${response}`
            );
            return {
                category: 'General Inquiry',
                confidence: 0.5
            };
        }
    }

    /**
     * Analyze sentiment of ticket using LLM
     */
    private async analyzeSentiment(content: string): Promise<{
        sentiment: 'positive' | 'negative' | 'neutral';
        score: number;
        explanation: string;
    }> {
        const ticket = JSON.stringify(content);

        // let llm = await this.intergrationService.getMyModel(ticket.user_id);

        const prompt = PromptTemplate.fromTemplate(
            `Analyze the sentiment of the following ticket content. Be precise and objective.

Ticket Content:
{content}

Respond with ONLY a JSON object (no markdown, no code blocks) with these fields:
- sentiment: "positive", "negative", or "neutral"
- score: confidence score 0-1
- explanation: brief explanation of the sentiment

JSON Response:`
        );

        const chain = RunnableSequence.from([
            prompt,
            this.llm,
            new StringOutputParser()
        ]);

        const response = await chain.invoke({ content: ticket });

        try {
            const cleanedResponse = response
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();
            return JSON.parse(cleanedResponse);
        } catch (error) {
            this.logger.warn(`Failed to parse sentiment response: ${response}`);
            return {
                sentiment: 'neutral',
                score: 0.5,
                explanation: 'Could not determine sentiment'
            };
        }
    }

    /**
     * Extract keywords from ticket using LLM
     */
    private async extractKeywords(content: string): Promise<{
        keywords: string[];
        topics: string[];
    }> {
        const ticket: string = JSON.stringify(content);

        // let llm = await this.intergrationService.getMyModel(ticket.user_id);
        const prompt = PromptTemplate.fromTemplate(
            `Extract the most important keywords and topics from the following ticket.

Ticket Content:
{content}

Respond with ONLY a JSON object (no markdown, no code blocks) with these fields:
- keywords: array of 5-10 important single words or short phrases
- topics: array of 3-5 main topics covered

JSON Response:`
        );

        const chain = RunnableSequence.from([
            prompt,
            this.llm,
            new StringOutputParser()
        ]);

        const response = await chain.invoke({ content: ticket });

        try {
            const cleanedResponse = response
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();
            return JSON.parse(cleanedResponse);
        } catch (error) {
            this.logger.warn(`Failed to parse keywords response: ${response}`);
            return {
                keywords: [],
                topics: []
            };
        }
    }

    /**
     * Generate AI response to ticket
     */
    private async generateResponse(
        content: string,
        context?: any
    ): Promise<{
        response: string;
        tone: 'professional' | 'friendly' | 'formal';
        suggestedActions: string[];
    }> {
        const contextStr = context ? JSON.stringify(context) : '';

        const prompt = PromptTemplate.fromTemplate(
            `You are a professional customer support agent. Generate a helpful, empathetic response to the following ticket.

Be concise but complete. Maintain a professional yet friendly tone.
Include any relevant next steps or actions if applicable.

${contextStr ? `Context: ${contextStr}\n\n` : ''}Ticket Content:
{content}

Generate a helpful response to this ticket. Also suggest 2-3 actions that could help resolve the issue.

Respond with ONLY a JSON object (no markdown, no code blocks) with these fields:
- response: your response to the customer
- tone: "professional", "friendly", or "formal"
- suggestedActions: array of suggested actions

JSON Response:`
        );

        const chain = RunnableSequence.from([
            prompt,
            this.llm,
            new StringOutputParser()
        ]);

        const response = await chain.invoke({ content });

        try {
            const cleanedResponse = response
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();
            return JSON.parse(cleanedResponse);
        } catch (error) {
            this.logger.warn(
                `Failed to parse response generation: ${response}`
            );
            return {
                response: response,
                tone: 'professional',
                suggestedActions: []
            };
        }
    }

    /**
     * Determine ticket priority using LLM
     */
    private async determinePriority(content: string): Promise<{
        priority: 'HOT' | 'COLD' | 'WARM';
    }> {
        // const ticket = JSON.parse(content);

        // let llm = await this.intergrationService.getMyModel(ticket.user_id);

        const prompt = PromptTemplate.fromTemplate(
            `You are a ticket prioritization expert. Analyze the following ticket and determine its priority.

Ticket Content:
{content}

Respond with ONLY a JSON object (no markdown, no code blocks) with this field:
- priority: "HOT", "COLD", or "WARM"

JSON Response:`
        );

        const chain = RunnableSequence.from([
            prompt,
            this.llm,
            new StringOutputParser()
        ]);

        const response = await chain.invoke({ content });

        try {
            // Parse JSON from response (handle potential markdown formatting)
            const cleanedResponse = response
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();
            return JSON.parse(cleanedResponse);
        } catch (error) {
            this.logger.warn(`Failed to parse priority response: ${response}`);
            return {
                priority: 'WARM'
            };
        }
    }

    /**
     * Determine if a ticket should be resolved using LLM
     */
    private async shouldResolve(content: string): Promise<{
        resolve: boolean;
    }> {
        const ticket = JSON.stringify(content);

        // let llm = await this.intergrationService.getMyModel(ticket.user_id);

        const prompt = PromptTemplate.fromTemplate(
            `You are a ticket analysis expert. Analyze the following ticket content and determine if the issue is resolved.

Ticket Content:
{content}

Respond with ONLY a JSON object (no markdown, no code blocks) with this field:
- resolve: true or false

JSON Response:`
        );

        const chain = RunnableSequence.from([
            prompt,
            this.llm,
            new StringOutputParser()
        ]);

        const response = await chain.invoke({ content: ticket });

        try {
            // Parse JSON from response (handle potential markdown formatting)
            const cleanedResponse = response
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();
            return JSON.parse(cleanedResponse);
        } catch (error) {
            this.logger.warn(
                `Failed to parse should_resolve response: ${response}`
            );
            return {
                resolve: false
            };
        }
    }

    /**
     * Get conversation history for a ticket (for multi-turn conversations)
     */
    getConversationHistory(ticketId: string): BaseMessage[] {
        return this.conversationCache.get(ticketId) || [];
    }

    /**
     * Add message to conversation history
     */
    addToConversationHistory(ticketId: string, message: BaseMessage): void {
        const history = this.conversationCache.get(ticketId) || [];
        history.push(message);
        this.conversationCache.set(ticketId, history);

        // Keep history to last 20 messages to avoid memory bloat
        if (history.length > 20) {
            history.shift();
        }
    }

    /**
     * Clear conversation history
     */
    clearConversationHistory(ticketId: string): void {
        this.conversationCache.delete(ticketId);
    }

    /**
     * Multi-turn conversation with AI
     */
    async chat(
        ticketId: string,
        userMessage: string,
        userId: string,
        context?: any
    ): Promise<{
        response: string;
        conversationId: string;
    }> {
        try {
            let llm = await this.intergrationService.getMyModel(userId);

            this.logger.log(`Chat initiated for ticket ${ticketId}`);

            const history = this.getConversationHistory(ticketId);

            const systemMessage = new SystemMessage(
                `You are a helpful support assistant for ticket ${ticketId}.
        ${context ? `Context: ${JSON.stringify(context)}` : ''}
        Provide helpful and accurate responses.`
            );

            const userMsg = new HumanMessage(userMessage);
            const messages = [systemMessage, ...history, userMsg];

            const response = await llm.invoke(messages);

            // Add to conversation history
            this.addToConversationHistory(ticketId, userMsg);
            this.addToConversationHistory(ticketId, response);

            const responseText =
                typeof response.content === 'string'
                    ? response.content
                    : JSON.stringify(response.content);

            return {
                response: responseText,
                conversationId: ticketId
            };
        } catch (error) {
            this.logger.error(
                `Chat error for ticket ${ticketId}: ${error.message}`
            );
            throw error;
        }
    }
}
