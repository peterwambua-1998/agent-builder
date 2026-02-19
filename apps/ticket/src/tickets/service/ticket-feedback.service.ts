import {
    Injectable,
    NotFoundException,
    Logger,
    InternalServerErrorException,
    BadRequestException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { TicketFeedback, Ticket } from '../models';
import { CreateTicketFeedbackDto } from '../dto/create-ticket-feedback.dto';

@Injectable()
export class TicketFeedbackService {
    private readonly logger = new Logger(TicketFeedbackService.name);

    constructor(
        @InjectModel(TicketFeedback)
        private ticketFeedbackModel: typeof TicketFeedback,
        @InjectModel(Ticket) private ticketModel: typeof Ticket
    ) {}

    async createFeedback(createFeedbackDto: Partial<CreateTicketFeedbackDto>) {
        try {
            this.logger.log(
                `Creating feedback for ticket: ${createFeedbackDto.ticket_id}`
            );

            // Validate required fields
            if (!createFeedbackDto.ticket_id) {
                throw new BadRequestException('Ticket ID is required');
            }

            // Validate that the ticket exists
            const ticket = await this.ticketModel.findByPk(
                createFeedbackDto.ticket_id
            );
            if (!ticket) {
                this.logger.warn(
                    `Ticket not found: ${createFeedbackDto.ticket_id}`
                );
                throw new NotFoundException(
                    `Ticket with ID ${createFeedbackDto.ticket_id} not found`
                );
            }

            // Set default values
            const feedbackData = {
                ...createFeedbackDto,
                feedback_date: createFeedbackDto.feedback_date || new Date(),
                feedback_type: createFeedbackDto.feedback_type || 'general',
                is_public:
                    createFeedbackDto.is_public !== undefined
                        ? createFeedbackDto.is_public
                        : true,
                customer_email:
                    createFeedbackDto.customer_email || ticket.requester_email,
                customer_name:
                    createFeedbackDto.customer_name || ticket.requester_name
            };

            const feedback =
                await this.ticketFeedbackModel.create(feedbackData);
            this.logger.log(
                `Feedback created successfully with ID: ${feedback.id} for ticket: ${createFeedbackDto.ticket_id}`
            );

            return await this.findFeedbackById(feedback.id);
        } catch (error) {
            this.handleError('createFeedback', error);
        }
    }

    async findFeedbacksByTicketId(ticketId: string) {
        try {
            this.logger.log(`Finding feedback for ticket: ${ticketId}`);

            const feedback = await this.ticketFeedbackModel.findAll({
                where: { ticket_id: ticketId },
                include: [
                    {
                        model: Ticket,
                        attributes: ['id', 'ticket_number', 'subject']
                    }
                ],
                order: [['feedback_date', 'DESC']]
            });

            this.logger.log(
                `Found ${feedback.length} feedback entries for ticket: ${ticketId}`
            );
            return feedback;
        } catch (error) {
            this.handleError('findFeedbacksByTicketId', error);
        }
    }

    async findFeedbackById(feedbackId: string) {
        try {
            this.logger.log(`Finding feedback by ID: ${feedbackId}`);

            const feedback = await this.ticketFeedbackModel.findByPk(
                feedbackId,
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
                        }
                    ]
                }
            );

            if (!feedback) {
                this.logger.warn(`Feedback not found: ${feedbackId}`);
                throw new NotFoundException(
                    `Feedback with ID ${feedbackId} not found`
                );
            }

            this.logger.log(`Feedback found: ${feedbackId}`);
            return feedback;
        } catch (error) {
            this.handleError('findFeedbackById', error);
        }
    }

    async findAllFeedback(page: number = 1, limit: number = 10, filters?: any) {
        try {
            this.logger.log(
                `Finding all feedback - page: ${page}, limit: ${limit}`
            );

            const whereClause: any = {};

            // Apply filters
            if (filters?.satisfaction_rating) {
                whereClause.satisfaction_rating = filters.satisfaction_rating;
            }
            if (filters?.feedback_type) {
                whereClause.feedback_type = filters.feedback_type;
            }
            if (filters?.is_public !== undefined) {
                whereClause.is_public = filters.is_public;
            }

            const result = await this.ticketFeedbackModel.findAndCountAll({
                where: whereClause,
                include: [
                    {
                        model: Ticket,
                        attributes: ['id', 'ticket_number', 'subject']
                    }
                ],
                limit,
                offset: (page - 1) * limit,
                order: [['feedback_date', 'DESC']]
            });

            this.logger.log(`Found ${result.count} feedback entries`);
            return result;
        } catch (error) {
            this.handleError('findAllFeedback', error);
        }
    }

    async updateFeedbackVisibility(feedbackId: string, isPublic: boolean) {
        try {
            this.logger.log(
                `Updating feedback visibility: ${feedbackId} to ${isPublic}`
            );

            const feedback = await this.findFeedbackById(feedbackId);

            await this.ticketFeedbackModel.update(
                { is_public: isPublic },
                { where: { id: feedbackId } }
            );

            this.logger.log(
                `Feedback visibility updated successfully: ${feedbackId}`
            );
            return await this.findFeedbackById(feedbackId);
        } catch (error) {
            this.handleError('updateFeedbackVisibility', error);
        }
    }

    async deleteFeedback(feedbackId: string) {
        try {
            this.logger.log(`Deleting feedback: ${feedbackId}`);

            const feedback = await this.findFeedbackById(feedbackId);

            await this.ticketFeedbackModel.destroy({
                where: { id: feedbackId }
            });

            this.logger.log(`Feedback deleted successfully: ${feedbackId}`);
            return { message: 'Feedback deleted successfully' };
        } catch (error) {
            this.handleError('deleteFeedback', error);
        }
    }

    async getFeedbackStatistics() {
        try {
            this.logger.log('Generating feedback statistics');

            const [
                totalFeedback,
                averageRating,
                ratingDistribution,
                feedbackByType
            ] = await Promise.all([
                this.ticketFeedbackModel.count(),
                this.ticketFeedbackModel.sequelize
                    ? this.ticketFeedbackModel.findOne({
                          attributes: [
                              [
                                  this.ticketFeedbackModel.sequelize.fn(
                                      'AVG',
                                      this.ticketFeedbackModel.sequelize.col(
                                          'satisfaction_rating'
                                      )
                                  ),
                                  'average'
                              ]
                          ],
                          raw: true
                      })
                    : { average: 0 },
                this.ticketFeedbackModel.sequelize
                    ? this.ticketFeedbackModel.findAll({
                          attributes: [
                              'satisfaction_rating',
                              [
                                  this.ticketFeedbackModel.sequelize.fn(
                                      'COUNT',
                                      '*'
                                  ),
                                  'count'
                              ]
                          ],
                          group: ['satisfaction_rating'],
                          raw: true
                      })
                    : [],
                this.ticketFeedbackModel.sequelize
                    ? this.ticketFeedbackModel.findAll({
                          attributes: [
                              'feedback_type',
                              [
                                  this.ticketFeedbackModel.sequelize.fn(
                                      'COUNT',
                                      '*'
                                  ),
                                  'count'
                              ]
                          ],
                          group: ['feedback_type'],
                          raw: true
                      })
                    : []
            ]);

            const statistics = {
                totalFeedback,
                averageRating: parseFloat(
                    (averageRating as any)?.average || 0
                ).toFixed(2),
                ratingDistribution,
                feedbackByType
            };

            this.logger.log('Feedback statistics generated successfully');
            return statistics;
        } catch (error) {
            this.handleError('getFeedbackStatistics', error);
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

        // Handle Sequelize validation errors
        if (error.name === 'SequelizeValidationError') {
            const validationMessages = error.errors
                .map((err) => err.message)
                .join(', ');
            this.logger.error(`Validation error: ${validationMessages}`);
            throw new BadRequestException(
                `Validation failed: ${validationMessages}`
            );
        }

        // Handle Sequelize database constraint errors
        if (error.name === 'SequelizeUniqueConstraintError') {
            this.logger.error(`Unique constraint error: ${error.message}`);
            throw new BadRequestException('Duplicate entry found');
        }

        // Handle foreign key constraint errors
        if (error.name === 'SequelizeForeignKeyConstraintError') {
            this.logger.error(`Foreign key constraint error: ${error.message}`);
            throw new BadRequestException('Referenced record not found');
        }

        throw new InternalServerErrorException(
            `Ticket feedback service error in ${context}: ${error?.message}`
        );
    }
}
