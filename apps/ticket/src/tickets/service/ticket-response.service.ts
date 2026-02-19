import {
    Injectable,
    NotFoundException,
    Logger,
    InternalServerErrorException,
    BadRequestException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { TicketResponse } from '../models/ticket-response.model';
import { TicketFeedback } from '../models/ticket-feedback.model';
import { Ticket } from '../models';
import { CreateTicketResponseDto } from '../dto/create-ticket-response.dto';
import { Op } from 'sequelize';

@Injectable()
export class TicketResponseService {
    private readonly logger = new Logger(TicketResponseService.name);

    constructor(
        @InjectModel(TicketResponse)
        private ticketResponseModel: typeof TicketResponse,
        @InjectModel(TicketFeedback)
        private ticketFeedbackModel: typeof TicketFeedback,
        @InjectModel(Ticket) private ticketModel: typeof Ticket
    ) {}

    async createResponse(createResponseDto: CreateTicketResponseDto) {
        try {
            this.logger.log(
                `Creating response for ticket: ${createResponseDto.ticket_id} by agent: ${createResponseDto.agent_id}`
            );

            // Set default values
            const responseData = {
                ...createResponseDto,
                response_date: createResponseDto.response_date || new Date(),
                is_public:
                    createResponseDto.is_public !== undefined
                        ? createResponseDto.is_public
                        : createResponseDto.response_type ===
                              'customer_response' ||
                          createResponseDto.response_type === 'status_update',
                attachments: createResponseDto.attachments || [],
                requires_customer_action:
                    createResponseDto.requires_customer_action || false,
                is_read_by_customer: false
            };

            const response =
                await this.ticketResponseModel.create(responseData);
            this.logger.log(
                `Response created successfully with ID: ${response.id} for ticket: ${createResponseDto.ticket_id}`
            );
            const ticket = await this.ticketModel.findByPk(
                createResponseDto.ticket_id
            );
            if (!ticket) {
                this.logger.warn(
                    `Ticket not found: ${createResponseDto.ticket_id}`
                );
                throw new NotFoundException(
                    `Ticket with ID ${createResponseDto.ticket_id} not found`
                );
            }
            // Update ticket's first_response_at if this is the first response
            if (
                createResponseDto.response_type === 'customer_response' &&
                !ticket.first_response_at
            ) {
                await this.ticketModel.update(
                    { first_response_at: new Date() },
                    { where: { id: createResponseDto.ticket_id } }
                );
                this.logger.log(
                    `Updated first_response_at for ticket: ${createResponseDto.ticket_id}`
                );
            }

            return response;
        } catch (error) {
            this.handleError('createResponse', error);
        }
    }

    async findResponsesByTicketId(
        ticketId: string,
        includeInternal: boolean = false
    ) {
        try {
            this.logger.log(
                `Finding responses for ticket: ${ticketId}, includeInternal: ${includeInternal}`
            );

            const whereClause: any = { ticket_id: ticketId };

            // Filter out internal notes unless specifically requested
            if (!includeInternal) {
                whereClause.is_public = true;
            }

            const responses = await this.ticketResponseModel.findAll({
                where: whereClause,
                include: [
                    {
                        model: Ticket,
                        attributes: ['id', 'ticket_number', 'subject']
                    },
                    {
                        model: TicketResponse,
                        as: 'parentResponse',
                        attributes: [
                            'id',
                            'response_text',
                            'response_type',
                            'agent_id'
                        ]
                    }
                ],
                order: [['response_date', 'ASC']]
            });

            this.logger.log(
                `Found ${responses.length} responses for ticket: ${ticketId}`
            );
            return responses;
        } catch (error) {
            this.handleError('findResponsesByTicketId', error);
        }
    }

    async findResponseById(responseId: string) {
        try {
            this.logger.log(`Finding response by ID: ${responseId}`);

            const response = await this.ticketResponseModel.findByPk(
                responseId,
                {
                    include: [
                        {
                            model: Ticket,
                            attributes: [
                                'id',
                                'ticket_number',
                                'subject',
                                'requester_name',
                                'requester_email'
                            ]
                        },
                        {
                            model: TicketResponse,
                            as: 'parentResponse',
                            attributes: [
                                'id',
                                'response_text',
                                'response_type',
                                'agent_id'
                            ]
                        }
                    ]
                }
            );

            if (!response) {
                this.logger.warn(`Response not found: ${responseId}`);
                throw new NotFoundException(
                    `Response with ID ${responseId} not found`
                );
            }

            this.logger.log(`Response found: ${responseId}`);
            return response;
        } catch (error) {
            this.handleError('findResponseById', error);
        }
    }

    async findAllResponses(
        page: number = 1,
        limit: number = 10,
        filters?: any
    ) {
        try {
            this.logger.log(
                `Finding all responses - page: ${page}, limit: ${limit}`
            );

            const whereClause: any = {};

            // Apply filters
            if (filters?.response_type) {
                whereClause.response_type = filters.response_type;
            }
            if (filters?.agent_id) {
                whereClause.agent_id = filters.agent_id;
            }
            if (filters?.is_public !== undefined) {
                whereClause.is_public = filters.is_public;
            }
            if (filters?.requires_customer_action !== undefined) {
                whereClause.requires_customer_action =
                    filters.requires_customer_action;
            }

            const result = await this.ticketResponseModel.findAndCountAll({
                where: whereClause,
                include: [
                    {
                        model: Ticket,
                        attributes: ['id', 'ticket_number', 'subject']
                    }
                ],
                limit,
                offset: (page - 1) * limit,
                order: [['response_date', 'DESC']]
            });

            this.logger.log(`Found ${result.count} responses`);
            return result;
        } catch (error) {
            this.handleError('findAllResponses', error);
        }
    }

    async markResponseAsRead(responseId: string, readByCustomerAt?: Date) {
        try {
            this.logger.log(`Marking response as read: ${responseId}`);

            const response = await this.findResponseById(responseId);

            await this.ticketResponseModel.update(
                {
                    is_read_by_customer: true,
                    read_by_customer_at: readByCustomerAt || new Date()
                },
                { where: { id: responseId } }
            );

            this.logger.log(`Response marked as read: ${responseId}`);
            return 'marked as read';
        } catch (error) {
            this.handleError('markResponseAsRead', error);
        }
    }

    async updateResponseVisibility(responseId: string, isPublic: boolean) {
        try {
            this.logger.log(
                `Updating response visibility: ${responseId} to ${isPublic}`
            );

            const response = await this.findResponseById(responseId);

            await this.ticketResponseModel.update(
                { is_public: isPublic },
                { where: { id: responseId } }
            );

            this.logger.log(
                `Response visibility updated successfully: ${responseId}`
            );
            return await this.findResponseById(responseId);
        } catch (error) {
            this.handleError('updateResponseVisibility', error);
        }
    }

    async deleteResponse(responseId: string) {
        try {
            this.logger.log(`Deleting response: ${responseId}`);

            const response = await this.findResponseById(responseId);

            // Check if this response has child responses
            const childResponses = await this.ticketResponseModel.findAll({
                where: { parent_response_id: responseId }
            });

            if (childResponses.length > 0) {
                this.logger.warn(
                    `Cannot delete response with child responses: ${responseId}`
                );
                throw new BadRequestException(
                    'Cannot delete response that has replies'
                );
            }

            await this.ticketResponseModel.destroy({
                where: { id: responseId }
            });

            this.logger.log(`Response deleted successfully: ${responseId}`);
            return { message: 'Response deleted successfully' };
        } catch (error) {
            this.handleError('deleteResponse', error);
        }
    }

    async getResponseStatistics(ticketId?: string) {
        try {
            this.logger.log(
                `Generating response statistics${ticketId ? ' for ticket: ' + ticketId : ''}`
            );

            const whereClause = ticketId ? { ticket_id: ticketId } : {};

            const [
                totalResponses,
                responsesByType,
                publicResponses,
                unreadResponses,
                responsesByAgent
            ] = await Promise.all([
                this.ticketResponseModel.count({ where: whereClause }),
                this.ticketResponseModel.findAll({
                    where: whereClause,
                    attributes: [
                        'response_type',
                        [
                            this.ticketResponseModel.sequelize?.fn(
                                'COUNT',
                                '*'
                            ) ?? 'count',
                            'count'
                        ]
                    ],
                    group: ['response_type'],
                    raw: true
                }),
                this.ticketResponseModel.count({
                    where: { ...whereClause, is_public: true }
                }),
                this.ticketResponseModel.count({
                    where: {
                        ...whereClause,
                        is_read_by_customer: false,
                        is_public: true
                    }
                }),
                this.ticketResponseModel.findAll({
                    where: whereClause,
                    attributes: [
                        'agent_id',
                        [
                            this.ticketResponseModel.sequelize?.fn(
                                'COUNT',
                                '*'
                            ) ?? 'count',
                            'count'
                        ]
                    ],
                    group: ['agent_id'],
                    raw: true,
                    limit: 10
                })
            ]);

            const statistics = {
                totalResponses,
                publicResponses,
                unreadResponses,
                responsesByType,
                topAgents: responsesByAgent
            };

            this.logger.log('Response statistics generated successfully');
            return statistics;
        } catch (error) {
            this.handleError('getResponseStatistics', error);
        }
    }

    async getTicketConversation(
        ticketId: string,
        includeInternal: boolean = false
    ) {
        try {
            this.logger.log(
                `Getting full conversation for ticket: ${ticketId}`
            );

            // Get both responses and feedback
            const [responses, feedback] = await Promise.all([
                this.findResponsesByTicketId(ticketId, includeInternal),
                this.ticketFeedbackModel.findAll({
                    where: { ticket_id: ticketId },
                    include: [
                        {
                            model: Ticket,
                            attributes: ['id', 'ticket_number', 'subject']
                        }
                    ],
                    order: [['feedback_date', 'ASC']]
                })
            ]);

            // Build complete conversation with both responses and feedback
            const conversation = this.buildCompleteConversation(
                responses,
                feedback
            );

            this.logger.log(
                `Complete conversation built with ${conversation.length} messages for ticket: ${ticketId}`
            );
            return conversation;
        } catch (error) {
            this.handleError('getTicketConversation', error);
        }
    }

    private buildCompleteConversation(
        responses: TicketResponse[],
        feedback: any[]
    ): any[] {
        const allMessages: any[] = [];

        // Add responses with type indicator
        responses.forEach((response) => {
            allMessages.push({
                ...response.toJSON(),
                message_type: 'response',
                timestamp: response.response_date,
                author_type: 'admin',
                content: response.response_text,
                visibility: response.is_public ? 'public' : 'internal',
                requires_action: response.requires_customer_action,
                read_status: response.is_read_by_customer
            });
        });

        // Add feedback with type indicator
        feedback.forEach((fb) => {
            allMessages.push({
                ...fb.toJSON(),
                message_type: 'feedback',
                timestamp: fb.feedback_date,
                author_type: 'customer',
                content: fb.feedback_text,
                rating: fb.satisfaction_rating,
                feedback_category: fb.feedback_type,
                visibility: fb.is_public ? 'public' : 'private'
            });
        });

        // Sort all messages by timestamp
        allMessages.sort(
            (a, b) =>
                new Date(a.timestamp).getTime() -
                new Date(b.timestamp).getTime()
        );

        // Build threaded conversation
        return this.buildThreadedConversation(allMessages);
    }

    private buildThreadedConversation(messages: any[]): any[] {
        const messageMap = new Map();
        const rootMessages: string[] = [];

        // First pass: create map and identify root messages
        messages.forEach((message) => {
            const messageId = message.id;
            messageMap.set(messageId, { ...message, replies: [] });

            // Check if this is a root message (no parent or is feedback)
            if (
                !message.parent_response_id ||
                message.message_type === 'feedback'
            ) {
                rootMessages.push(messageId);
            }
        });

        // Second pass: build the tree structure for responses only
        messages.forEach((message) => {
            if (
                message.parent_response_id &&
                message.message_type === 'response'
            ) {
                const parent = messageMap.get(message.parent_response_id);
                if (parent) {
                    parent.replies.push(messageMap.get(message.id));
                }
            }
        });

        // Return chronologically ordered conversation with threading
        return rootMessages.map((id) => messageMap.get(id)).filter(Boolean);
    }

    async getTicketTimeline(
        ticketId: string,
        includeInternal: boolean = false
    ) {
        try {
            this.logger.log(
                `Getting conversation timeline for ticket: ${ticketId}`
            );

            // Get ticket details, responses, and feedback
            const [ticket, responses, feedback] = await Promise.all([
                this.ticketModel.findByPk(ticketId, {
                    attributes: [
                        'id',
                        'ticket_number',
                        'subject',
                        'description',
                        'requester_name',
                        'requester_email',
                        'createdAt'
                    ]
                }),
                this.findResponsesByTicketId(ticketId, includeInternal),
                this.ticketFeedbackModel.findAll({
                    where: { ticket_id: ticketId },
                    order: [['feedback_date', 'ASC']]
                })
            ]);

            if (!ticket) {
                throw new NotFoundException(
                    `Ticket with ID ${ticketId} not found`
                );
            }

            // Build timeline
            const timeline: any[] = [];

            // Add ticket creation as first event
            timeline.push({
                id: ticket.id,
                type: 'ticket_created',
                timestamp: ticket.createdAt,
                author_type: 'customer',
                author_name: ticket.requester_name,
                author_email: ticket.requester_email,
                content: {
                    subject: ticket.subject,
                    description: ticket.description
                },
                visibility: 'public'
            });

            // Add all responses
            responses.forEach((response) => {
                timeline.push({
                    id: response.id,
                    type: 'admin_response',
                    response_type: response.response_type,
                    timestamp: response.response_date,
                    author_type: 'admin',
                    agent_id: response.agent_id,
                    content: response.response_text,
                    attachments: response.attachments,
                    visibility: response.is_public ? 'public' : 'internal',
                    requires_customer_action: response.requires_customer_action,
                    is_read_by_customer: response.is_read_by_customer,
                    parent_response_id: response.parent_response_id
                });
            });

            // Add all feedback
            feedback.forEach((fb) => {
                timeline.push({
                    id: fb.id,
                    type: 'customer_feedback',
                    timestamp: fb.feedback_date,
                    author_type: 'customer',
                    author_name: fb.customer_name,
                    author_email: fb.customer_email,
                    content: fb.feedback_text,
                    satisfaction_rating: fb.satisfaction_rating,
                    feedback_type: fb.feedback_type,
                    visibility: fb.is_public ? 'public' : 'private'
                });
            });

            // Sort chronologically
            timeline.sort(
                (a, b) =>
                    new Date(a.timestamp).getTime() -
                    new Date(b.timestamp).getTime()
            );

            const result = {
                ticket: {
                    id: ticket.id,
                    ticket_number: ticket.ticket_number,
                    subject: ticket.subject
                },
                timeline,
                stats: {
                    total_messages: timeline.length,
                    admin_responses: responses.length,
                    customer_feedback: feedback.length,
                    public_messages: timeline.filter(
                        (msg) => msg.visibility === 'public'
                    ).length,
                    internal_messages: timeline.filter(
                        (msg) => msg.visibility === 'internal'
                    ).length
                }
            };

            this.logger.log(
                `Timeline built with ${timeline.length} total interactions for ticket: ${ticketId}`
            );
            return result;
        } catch (error) {
            this.handleError('getTicketTimeline', error);
        }
    }

    private handleError(context: string, error: any): never {
        this.logger.error(`[${context}] ${error?.message}`, error?.stack);

        if (
            error instanceof NotFoundException ||
            error instanceof BadRequestException
        ) {
            throw error;
        }

        throw new InternalServerErrorException(
            `Ticket response service error in ${context}: ${error?.message}`
        );
    }
}
