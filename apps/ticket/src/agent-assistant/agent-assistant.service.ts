import { Injectable } from '@nestjs/common';
import { TicketAIService } from '../ai/services/ticket-ai.service';
import { InjectModel } from '@nestjs/sequelize';
import { Ticket } from '../tickets/models/ticket.model';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { Op } from 'sequelize';

interface AgentContext {
    ticketId: string;
    projectId: string;
    agentId: string;
    ticketData?: any;
}

interface RecommendedAction {
    type:
        | 'assign'
        | 'escalate'
        | 'category_update'
        | 'priority_update'
        | 'tag_add'
        | 'request_info'
        | 'resolve';
    description: string;
    confidence: number;
    actionDetails: Record<string, any>;
}

interface SimilarTicket {
    id: string;
    ticketNumber: string;
    title: string;
    description: string;
    status: number;
    similarity: number;
    resolution?: string;
}

interface IssueDiagnosis {
    category: string;
    subcategory?: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    rootCause?: string;
    suggestedResolution?: string;
    confidence: number;
}

/**
 * Agent Assistant Service
 * Provides AI-powered suggestions for agents including:
 * - Response generation
 * - Issue diagnosis
 * - Similar ticket finding
 * - Action recommendations
 */
@Injectable()
export class AgentAssistantService {
    constructor(
        private aiService: TicketAIService,
        @InjectModel(Ticket) private ticketModel: typeof Ticket,
        private httpService: HttpService
    ) {}

    /**
     * Generate suggested response for an agent
     */
    async generateSuggestedResponse(
        ticketId: string,
        userId: string,
        context?: string
    ): Promise<{ response: string; tone: string; suggestedActions: string[] }> {
        try {
            const ticket = await this.ticketModel.findByPk(ticketId);
            if (!ticket) {
                throw new Error('Ticket not found');
            }

            const result = await this.aiService.analyzeTicket({
                ticketId,
                projectId: ticket.project_id || 'unknown',
                ticketContent: ticket,
                operation: 'generate_response',
                context: {
                    subject: ticket.subject,
                    description: ticket.description,
                    additionalContext: context || '',
                    previousResponses: []
                },
                userId
            });

            if (result.operation === 'generate_response') {
                return {
                    response: result.result.response || '',
                    tone: result.result.tone || 'professional',
                    suggestedActions: result.result.suggestedActions || []
                };
            }

            throw new Error('Unexpected AI result');
        } catch (error) {
            console.error('Error generating suggested response:', error);
            throw error;
        }
    }

    /**
     * Diagnose issue from ticket description
     */
    async diagnoseIssue(
        ticketId: string,
        userId: string
    ): Promise<IssueDiagnosis> {
        try {
            const ticket = await this.ticketModel.findByPk(ticketId);
            if (!ticket) {
                throw new Error('Ticket not found');
            }

            // Use categorization for issue diagnosis
            const result = await this.aiService.analyzeTicket({
                ticketId,
                projectId: ticket.project_id || 'unknown',
                ticketContent: ticket,
                operation: 'categorize',
                userId
            });

            if (result.operation === 'categorize') {
                return {
                    category: result.result.category || 'Unknown',
                    subcategory: result.result.subcategory,
                    severity: this.determineSeverity(
                        ticket.priority_id || 'medium'
                    ),
                    confidence: result.result.confidence || 0.7
                };
            }

            throw new Error('Unexpected AI result');
        } catch (error) {
            console.error('Error diagnosing issue:', error);
            throw error;
        }
    }

    /**
     * Find similar resolved tickets
     */
    async findSimilarTickets(
        ticketId: string,
        limit: number = 5,
        userId: string
    ): Promise<SimilarTicket[]> {
        try {
            console.log('getting');
            const ticket = await this.ticketModel.findByPk(ticketId);
            if (!ticket) {
                throw new Error('Ticket not found');
            }

            const ticketContent = `Subject: ${ticket.subject}\nDescription: ${ticket.description}`;

            // Search for tickets in the same project, excluding the current ticket
            const potentialMatches = await this.ticketModel.findAll({
                where: {
                    project_id: ticket.project_id,
                },
                limit: limit * 4, // Fetch more candidates for AI scoring
                order: [['updatedAt', 'DESC']]
            });

            // Calculate similarity scores using AI
            const scoredTickets = await Promise.all(
                potentialMatches.map(async (t) => {
                    const comparisonContent = `Subject: ${t.subject}\nDescription: ${t.description}`;
                    
                    const similarityResult = await this.aiService.analyzeTicket({
                        ticketId,
                        projectId: ticket.project_id || 'unknown',
                        ticketContent: ticketContent,
                        operation: 'calculate_similarity',
                        context: comparisonContent,
                        userId
                    });

                    return {
                        ticket: t,
                        similarity: similarityResult.result.similarity || 0
                    };
                })
            );

            return scoredTickets
                .filter((st) => st.similarity > 0.4) // Filter by relevance threshold
                .sort((a, b) => b.similarity - a.similarity)
                .slice(0, limit)
                .map((st) => ({
                    id: st.ticket.id,
                    ticketNumber: st.ticket.ticket_number,
                    title: st.ticket.subject,
                    description: st.ticket.description,
                    status: st.ticket.status_id,
                    similarity: st.similarity,
                    resolution: this.extractResolutionStrategy(st.ticket)
                }));
        } catch (error) {
            console.error('Error finding similar tickets:', error);
            return [];
        }
    }

    private extractResolutionStrategy(ticket: Ticket): string {
        // If there's an explicit resolution field or remarks, use that
        const resolutionText = ticket.remarks || (ticket as any).resolution;
        if (resolutionText && resolutionText.length > 10) {
            return resolutionText;
        }
        // Fallback: If no explicit resolution, returning a generic message or checking last comment would be ideal
        // For now, return a placeholder if empty to prompt user to check details
        return 'See ticket details for resolution steps.';
    }

    /**
     * Recommend next actions for the agent
     */
    async recommendActions(
        ticketId: string,
        userId: string
    ): Promise<RecommendedAction[]> {
        try {
            const ticket = await this.ticketModel.findByPk(ticketId);
            if (!ticket) {
                throw new Error('Ticket not found');
            }

            const recommendations: RecommendedAction[] = [];
            const description = ticket.description || '';
            const lowerDesc = description.toLowerCase();

            // 1. Request Info Recommendation
            // Heuristic: Short description or explicit keywords suggesting ambiguity
            if (
                description.length < 50 ||
                (lowerDesc.includes('not working') && description.length < 80)
            ) {
                recommendations.push({
                    type: 'request_info',
                    description: 'Request more information from the customer',
                    confidence: 0.85,
                    actionDetails: {
                        reason: 'Description is too brief to diagnose the issue.',
                        suggestedQuestion:
                            'Could you please provide more details or steps to reproduce the issue?'
                    }
                });
            }

            // Sentiment analysis for urgency
            const sentimentResult = await this.aiService.analyzeTicket({
                ticketId,
                projectId: ticket.project_id || 'unknown',
                ticketContent: ticket,
                operation: 'sentiment_analysis',
                userId
            });

            const sentiment = sentimentResult.result.sentiment || 'neutral';
            const sentimentScore = sentimentResult.result.score || 0;

            // 2. Escalate Recommendation
            // Check for management keywords or high negative sentiment
            const escalationKeywords = [
                'manager',
                'supervisor',
                'legal',
                'lawyer',
                'sue',
                'urgent',
                'immediately'
            ];
            const hasEscalationKeyword = escalationKeywords.some((kw) =>
                lowerDesc.includes(kw)
            );

            if (
                (sentiment === 'negative' && Math.abs(sentimentScore) > 0.7) ||
                hasEscalationKeyword
            ) {
                recommendations.push({
                    type: 'escalate',
                    description: 'Escalate to management or senior support',
                    confidence: hasEscalationKeyword
                        ? 0.9
                        : Math.abs(sentimentScore),
                    actionDetails: {
                        reason: hasEscalationKeyword
                            ? 'Customer mentioned escalation keywords'
                            : `Negative sentiment (${sentiment}) detected`,
                        priority: 'High'
                    }
                });
            }

            // 3. Priority Update Recommendation (existing logic refined)
            if (
                sentiment === 'negative' &&
                Math.abs(sentimentScore) > 0.6 &&
                !hasEscalationKeyword
            ) {
                recommendations.push({
                    type: 'priority_update',
                    description: 'Increase priority level',
                    confidence: Math.abs(sentimentScore),
                    actionDetails: {
                        newPriority: 'high',
                        reason: `Customer sentiment is ${sentiment}`
                    }
                });
            }

            // Categorization for category/specialist recommendation
            const categoryResult = await this.aiService.analyzeTicket({
                ticketId,
                projectId: ticket.project_id || 'unknown',
                ticketContent: ticket,
                operation: 'categorize',
                userId
            });

            // 4. Category Update / Assign to Specialist
            if (
                categoryResult.result.category &&
                categoryResult.result.category !== ticket.category_id
            ) {
                const newCategory = categoryResult.result.category;
                recommendations.push({
                    type: 'category_update',
                    description: `Update category to ${newCategory}`,
                    confidence: categoryResult.result.confidence || 0.7,
                    actionDetails: {
                        newCategory: newCategory,
                        reason: 'AI analysis suggests better category match'
                    }
                });

                // If category implies a specialist (simple heuristic for demo)
                const technicalCategories = [
                    'Technical Support',
                    'Engineering',
                    'Database',
                    'Security'
                ];
                if (
                    technicalCategories.some((tc) => newCategory.includes(tc))
                ) {
                    recommendations.push({
                        type: 'assign',
                        description: `Assign to ${newCategory} Specialist`,
                        confidence: 0.75,
                        actionDetails: {
                            role: 'Specialist',
                            department: newCategory,
                            reason: 'Issue requires technical expertise'
                        }
                    });
                }
            }

            // 5. Resolve Recommendation
            // Check for positive closure keywords
            const closureKeywords = [
                'thank you',
                'working now',
                'resolved',
                'fixed',
                'good to go'
            ];
            if (
                closureKeywords.some((kw) => lowerDesc.includes(kw)) &&
                sentiment === 'positive'
            ) {
                recommendations.push({
                    type: 'resolve',
                    description: 'Mark ticket as resolved',
                    confidence: 0.8,
                    actionDetails: {
                        reason: 'Customer indicates issue is fixed'
                    }
                });
            }

            // Sort by confidence
            recommendations.sort((a, b) => b.confidence - a.confidence);

            return recommendations;
        } catch (error) {
            console.error('Error recommending actions:', error);
            return [];
        }
    }

    /**
     * Get multi-turn conversation with AI assistant
     */
    async chat(
        ticketId: string,
        message: string,
        userId: string
    ): Promise<{ response: string; context?: Record<string, any> }> {
        try {
            const ticket = await this.ticketModel.findByPk(ticketId);
            if (!ticket) {
                throw new Error('Ticket not found');
            }

            // For multi-turn conversation, use the AI service's chat method
            const result = await this.aiService.chat(
                ticketId,
                message,
                userId,
                {
                    subject: ticket.subject,
                    description: ticket.description,
                    status: ticket.status_id
                }
            );

            return {
                response:
                    result.response || 'I could not process that request.',
                context: { conversationId: result.conversationId }
            };
        } catch (error) {
            console.error('Error in chat:', error);
            throw error;
        }
    }

    // Helper Methods

    private determineSeverity(
        priority: string
    ): 'low' | 'medium' | 'high' | 'critical' {
        const priorityMap: Record<
            string,
            'low' | 'medium' | 'high' | 'critical'
        > = {
            low: 'low',
            medium: 'medium',
            high: 'high',
            critical: 'critical',
            urgent: 'critical'
        };
        return priorityMap[priority.toLowerCase()] || 'medium';
    }


}
