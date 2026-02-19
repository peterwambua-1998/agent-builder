import {
    Injectable,
    NotFoundException,
    Logger,
    InternalServerErrorException,
    BadRequestException,
    Inject
} from '@nestjs/common';
import { CreateTicketDto } from '../dto/create-ticket.dto';
import { UpdateTicketDto } from '../dto/update-ticket.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Ticket } from '../models/ticket.model';
import { ticketStatusEnum } from '../enums/ticket-status.enum';
import { Channel } from '../../channel/channel.model';
import { Op, where, col, fn, cast, literal } from 'sequelize';
import { startOfToday, endOfToday, startOfWeek, endOfWeek } from 'date-fns';
import { EmailService } from './email.service';
import { ClientProxy } from '@nestjs/microservices';
import { WorkflowExecutorService } from '../../routing/services/workflow-executor.service';
import { SLAManagerService } from '../../sla/services/sla-manager.service';

@Injectable()
export class TicketsService {
    private readonly logger = new Logger(TicketsService.name);

    constructor(
        @InjectModel(Ticket) private readonly ticketModel: typeof Ticket,
        private readonly emailService: EmailService,
        private readonly workflowExecutorService: WorkflowExecutorService,
        private readonly slaManagerService: SLAManagerService,

        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy
    ) { }

    async create(createTicketDto: Partial<CreateTicketDto>) {
        try {
            this.logger.log('Creating new ticket');

            if (!createTicketDto.subject || !createTicketDto.description) {
                throw new BadRequestException(
                    'Subject and description are required'
                );
            }

            // Generate ticket number if not provided
            if (!createTicketDto.ticket_number) {
                createTicketDto.ticket_number =
                    await this.generateTicketNumber();
            }

            const ticket = await this.ticketModel.create(createTicketDto);
            this.logger.log(
                `Ticket created successfully with id: ${ticket.id} and number: ${ticket.ticket_number}`
            );

            // Fetch ticket with relations for email
            const res = await this.findOne(ticket.id);

            // 🔹 Send email in the background (non-blocking)
            if (res) {
                setImmediate(async () => {
                    try {
                        await this.emailService.confirmTicketCreated(
                            res.requester_email,
                            res.ticket_number,
                            res.subject,
                            res.requester_name
                        );
                        this.logger.log(
                            `Ticket creation email sent to ${res.requester_email}`
                        );
                    } catch (emailError) {
                        this.logger.error(
                            `Failed to send ticket creation email to ${res.requester_email}:`,
                            emailError
                        );
                    }
                });
            }

            // 🔹 Trigger workflows for ticket_created event (non-blocking)
            if (res && res.project_id) {
                setImmediate(async () => {
                    try {
                        await this.workflowExecutorService.executeWorkflows(
                            res.project_id,
                            ticket,
                            'ticket_created'
                        );
                        this.logger.log(
                            `Workflows triggered for ticket ${res.id} (ticket_created)`
                        );
                    } catch (workflowError) {
                        this.logger.error(
                            `Failed to execute workflows for ticket ${res.id}:`,
                            workflowError
                        );
                    }
                });
            }

            // Return ticket immediately
            return res;
        } catch (error) {
            this.handleError('create', error);
        }
    }

    async findAll(project_id?: string, page: number = 1, limit: number = 10) {
        try {
            this.logger.log(`Finding tickets - page: ${page}, limit: ${limit}`);
            const offset = (page - 1) * limit;
            const { rows: tickets, count: total } =
                await this.ticketModel.findAndCountAll({
                    limit,
                    offset,
                    where: {
                        deletedAt: null,
                        project_id
                    },
                    include: [{ model: Channel, required: false }],
                    order: [['createdAt', 'DESC']]
                });

            const totalPages = Math.ceil(total / limit);
            const hasNextPage = page < totalPages;
            const hasPrevPage = page > 1;

            return {
                data: tickets,
                page,
                limit,
                total,
                totalPages,
                hasNextPage,
                hasPrevPage
            };
        } catch (error) {
            this.handleError('findAll -tickets', error);
        }
    }

    async findOne(id: string) {
        try {
            this.logger.log(`Finding ticket with id: ${id}`);
            const ticket = await this.ticketModel.findOne({
                where: {
                    id: id
                },
                include: [{ model: Channel, required: false }]
            });
            if (ticket) {
                this.logger.log(`Ticket found: ${id}`);
            } else {
                this.logger.warn(`Ticket not found: ${id}`);
            }
            return ticket;
        } catch (error) {
            this.handleError('findOne', error);
        }
    }
    private extractUniqueAgents(tickets: any[]) {
        const uniqueAgentsMap = new Map<string, any>();

        for (const ticket of tickets) {
            const agent = ticket.assigned_to;
            if (agent && agent.id) {
                if (!uniqueAgentsMap.has(agent.id)) {
                    uniqueAgentsMap.set(agent.id, {
                        ...agent,
                        ticketCount: 1 // start count at 1
                    });
                } else {
                    const existing = uniqueAgentsMap.get(agent.id);
                    existing.ticketCount += 1; // increment count
                }
            }
        }

        // Convert map to array
        return Array.from(uniqueAgentsMap.values());
    }

    private buildPagination(page: number, limit: number, total: number) {
        return {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPrevPage: page > 1
        };
    }

    async getAgentsAssignedToCategory(
        categoryId: string,
        currentTicketId: string,
        page = 1,
        limit = 10
    ) {
        try {
            this.logger.log(
                `Getting agents assigned to category: ${categoryId}`
            );

            const offset = (page - 1) * limit;

            const { rows: tickets, count: total } =
                await this.ticketModel.findAndCountAll({
                    where: {
                        category_id: categoryId,
                        deletedAt: null,
                        id: { [Op.ne]: currentTicketId }
                    },
                    attributes: ['assigned_to'],
                    offset,
                    limit
                });

            const agents = this.extractUniqueAgents(tickets);

            return {
                data: agents,
                pagination: this.buildPagination(page, limit, total)
            };
        } catch (error) {
            this.handleError('getAgentsAssignedToCategory', error);
        }
    }

    /*
    Get agents assigned to tickets created by a specific user, excluding a specific ticket.
    */

    async getAgentsAssignedToUser(userId: string, currentTicketId: string, page = 1, limit = 10) {
        try {
            this.logger.log(`Getting agents assigned to user: ${userId}`);
            const isEmail = (value: string) => /\S+@\S+\.\S+/.test(value);

            const where: any = {
                deletedAt: null,
                id: { [Op.ne]: currentTicketId }
            };

            if (isEmail(userId)) {
                where.requester_email = userId; // filter by email
            } else {
                where.user_id = userId; // filter by user_id
            }

            const offset = (page - 1) * limit;

            const { rows: tickets, count: total } =
                await this.ticketModel.findAndCountAll({
                    where,
                    attributes: ['assigned_to'],
                    offset,
                    limit
                });

            const agents = this.extractUniqueAgents(tickets);

            return {
                data: agents,
                pagination: this.buildPagination(page, limit, total)
            };
        } catch (error) {
            this.handleError('getAgentsAssignedToUser', error);
        }
    }

    async getTicketsAssignedToAgent(agentId: string, page = 1, limit = 10) {
        try {
            this.logger.log(`Fetching tickets assigned to agent: ${agentId}`);

            const offset = (page - 1) * limit;

            // Query tickets where JSON field assigned_to->>'id' = agentId
            const { rows: tickets, count: total } =
                await this.ticketModel.findAndCountAll({
                    where: {
                        deletedAt: null,
                        [Op.and]: [literal(`assigned_to->>'id' = '${agentId}'`)] // JSON field match
                    },
                    limit,
                    offset,
                    include: [{ model: Channel, required: false }],
                    order: [['createdAt', 'DESC']]
                });

            this.logger.log(
                `Found ${tickets.length} tickets assigned to agent ${agentId}`
            );

            return {
                data: tickets,
                pagination: this.buildPagination(page, limit, total)
            };
        } catch (error) {
            this.handleError('getTicketsAssignedToAgent', error);
        }
    }

    async getTicketStatusSummaryByAgent(agentId: string) {
        try {
            this.logger.log(
                `Fetching ticket status summary for agent: ${agentId}`
            );

            // Query tickets assigned to this agent
            const tickets = await this.ticketModel.findAll({
                attributes: ['status_id', [fn('COUNT', col('id')), 'count']],
                where: {
                    deletedAt: null,
                    [Op.and]: [literal(`assigned_to->>'id' = '${agentId}'`)]
                },
                group: ['status_id'],
                raw: true
            });

            this.logger.log(
                `Ticket status summary for agent ${agentId}: ${JSON.stringify(tickets)}`
            );
            return tickets; // [{ status_id: "open", count: 5 }, ...]
        } catch (error) {
            this.handleError('getTicketStatusSummaryByAgent', error);
        }
    }

    async getTicketSummary(agentId?: string) {
        try {
            const todayStart = startOfToday();
            const todayEnd = endOfToday();
            const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
            const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });

            const agentFilter = agentId
                ? literal(`assigned_to->>'id' = '${agentId}'`)
                : undefined;

            // Run all counts in parallel
            const [dueTodayCount, overdueCount, resolvedThisWeekCount] =
                await Promise.all([
                    this.ticketModel.count({
                        where: {
                            deletedAt: null,
                            due_date: {
                                [Op.between]: [
                                    todayStart.toISOString(),
                                    todayEnd.toISOString()
                                ]
                            },
                            ...(agentId && { [Op.and]: [agentFilter] })
                        }
                    }),
                    this.ticketModel.count({
                        where: {
                            deletedAt: null,
                            due_date: { [Op.lt]: todayStart.toISOString() },
                            resolved_at: null,
                            ...(agentId && { [Op.and]: [agentFilter] })
                        }
                    }),
                    this.ticketModel.count({
                        where: {
                            deletedAt: null,
                            resolved_at: {
                                [Op.between]: [
                                    weekStart.toISOString(),
                                    weekEnd.toISOString()
                                ]
                            },
                            ...(agentId && { [Op.and]: [agentFilter] })
                        }
                    })
                ]);

            return {
                dueToday: dueTodayCount,
                overdue: overdueCount,
                resolvedThisWeek: resolvedThisWeekCount
            };
        } catch (error) {
            this.handleError('getTicketSummary', error);
        }
    }

    // number of loads per agent

    async ticketsLoadPerAgent(agentId: string) {
        try {
            this.logger.log(`Calculating load for agent: ${agentId}`);

            const tickets = await this.ticketModel.findAndCountAll({
                where: {
                    deletedAt: null,
                    closed_at: null,
                    [Op.and]: [literal(`assigned_to->>'id' = :agentId`)]
                },
                replacements: {
                    agentId: agentId
                }
            });

            const load = tickets.count;
            this.logger.log(`Load for agent ${agentId}: ${load}`);

            return load;
        } catch (error) {
            this.handleError('ticketLoadPerAgent', error);
            return 0;
        }
    }

    async calculateAverageResponseTime(teamId: string) {
        try {
            const tickets = await this.ticketModel.findAll({
                where: {
                    deletedAt: null,
                    '$assigned_team.id$': teamId,
                    first_response_at: { [Op.ne]: null } // Only tickets with first response
                }
            });

            let totalResponseTime = 0;
            let totalTickets = 0;

            tickets.forEach((ticket) => {
                const createdAt = new Date(ticket.createdAt);
                const firstResponseAt = new Date(ticket.first_response_at);

                // Explicitly convert to number (milliseconds)
                const responseTimeMs =
                    firstResponseAt.getTime() - createdAt.getTime();
                const responseTimeHours = responseTimeMs / (1000 * 60 * 60); // Convert to hours

                totalResponseTime += responseTimeHours;
                totalTickets++;
            });

            const averageResponseTime =
                totalTickets > 0 ? totalResponseTime / totalTickets : 0;

            this.logger.log(
                `Average response time: ${averageResponseTime.toFixed(2)} hours`
            );
            return averageResponseTime;
        } catch (error) {
            this.handleError('calculateAverageResponseTime', error);
            return 0;
        }
    }

    async update(id: string, updateTicketDto: Partial<UpdateTicketDto>) {
        try {
            this.logger.log(`Updating ticket with id: ${id}`);

            const ticket = await this.findOne(id);
            if (!ticket) {
                throw new NotFoundException('Ticket not found');
            }

            // Handle attachments - append instead of replacing
            if (
                updateTicketDto.attachments &&
                Array.isArray(updateTicketDto.attachments)
            ) {
                const currentAttachments = ticket.attachments || [];
                const newAttachments = updateTicketDto.attachments;
                const attachmentSet = new Set([
                    ...currentAttachments,
                    ...newAttachments
                ]);
                updateTicketDto.attachments = Array.from(attachmentSet);

                this.logger.log(
                    `Added ${newAttachments.length} new attachments. Total: ${updateTicketDto.attachments.length}`
                );
            }

            // Handle remarks - append instead of overwrite
            if (updateTicketDto.remarks) {
                const existingRemarks = ticket.remarks || '';
                updateTicketDto.remarks = existingRemarks
                    ? `${existingRemarks}\n${updateTicketDto.remarks}`
                    : updateTicketDto.remarks;
                this.logger.log(`Remarks updated for ticket ${id}`);
            }

            // Handle assigned_to notifications
            if (
                updateTicketDto.assigned_to &&
                updateTicketDto.assigned_to?.id !== ticket.assigned_to?.id
            ) {
                const assignedToId = updateTicketDto.assigned_to.id;

                try {
                    const ticketSubject = ticket.subject || 'Unnamed Ticket';
                    const userId = ticket.user_id; // who created the ticket

                    this.adminClient.emit('notifications.create', {
                        createNotificationDto: {
                            projectId: ticket.project_id,
                            userId,
                            memberId: assignedToId,
                            type: 'TICKET_ASSIGNED',
                            title: `Ticket Assigned: ${ticketSubject}`,
                            message: `Hi ${updateTicketDto.assigned_to.name}, you have been assigned to ticket "${ticketSubject}".`,
                            relatedEntityId: ticket.id,
                            actionUrl: `/tickets/${ticket.id}`,
                            metadata: {
                                ticketId: ticket.id,
                                assignedBy: userId
                            }
                        },
                        userId: assignedToId
                    });

                    this.logger.log(
                        `Notification sent for ticket assignment to ${assignedToId}`
                    );
                } catch (notificationError) {
                    console.error(
                        `Failed to send ticket assignment notification: ${notificationError.message}`
                    );
                }
            }

            // Update the ticket in DB
            await this.ticketModel.update(updateTicketDto, { where: { id } });

            this.logger.log(`Ticket updated successfully: ${id}`);

            // 🔹 Trigger workflows for ticket_updated event (non-blocking)
            const updatedTicket = await this.findOne(id);
            if (updatedTicket && updatedTicket.project_id) {
                setImmediate(async () => {
                    try {
                        await this.workflowExecutorService.executeWorkflows(
                            updatedTicket.project_id,
                            updatedTicket,
                            'ticket_updated'
                        );
                        this.logger.log(
                            `Workflows triggered for ticket ${id} (ticket_updated)`
                        );
                    } catch (workflowError) {
                        this.logger.error(
                            `Failed to execute workflows for ticket ${id}:`,
                            workflowError
                        );
                    }
                });

                // 🔹 Trigger workflows for ticket_resolved event if status changed to resolved
                setImmediate(async () => {
                    try {
                        await this.workflowExecutorService.executeWorkflows(
                            updatedTicket.project_id,
                            updatedTicket,
                            'ticket_resolved'
                        );
                        this.logger.log(
                            `Workflows triggered for ticket ${id} (ticket_resolved)`
                        );
                    } catch (workflowError) {
                        this.logger.error(
                            `Failed to execute workflows for ticket ${id}:`,
                            workflowError
                        );
                    }
                });
            }

            return 'Ticket updated successfully';
        } catch (error) {
            this.handleError('update', error);
        }
    }

    async softRemove(id: string) {
        try {
            this.logger.log(`Removing ticket with id: ${id}`);
            const result = await this.ticketModel.destroy({
                where: {
                    id: id
                }
            });
            this.logger.log(`Ticket removed successfully: ${id}`);
            return result;
        } catch (error) {
            this.handleError('remove', error);
        }
    }

    async hardRemove(id: string) {
        try {
            this.logger.log(`Hard removing ticket with id: ${id}`);
            const result = await this.ticketModel.destroy({
                where: {
                    id: id
                },
                force: true // Permanently delete
            });
            this.logger.log(`Ticket hard removed successfully: ${id}`);
            return result;
        } catch (error) {
            this.handleError('hardRemove', error);
        }
    }

    async findByTicketNumber(ticketNumber: string, identifier: string) {
        try {
            this.logger.log(
                `Finding ticket with ticket number: ${ticketNumber} and identifier: ${identifier}`
            );
            const ticket = await this.ticketModel.findOne({
                where: {
                    ticket_number: ticketNumber,
                    [Op.or]: [
                        { requester_phone: identifier },
                        { requester_email: identifier }
                    ]
                },
                include: [{ model: Channel, required: false }]
            });
            if (ticket) {
                this.logger.log(
                    `Ticket found: ${ticketNumber} and identifier: ${identifier}`
                );
            } else {
                this.logger.warn(
                    `Ticket not found: ${ticketNumber} and identifier: ${identifier}`
                );
            }
            return ticket;
        } catch (error) {
            this.handleError('findByTicketNumber', error);
        }
    }

    async findByRequesterPhone(
        requesterPhone: string,
        project_id: string,
        page: number = 1,
        limit: number = 10
    ) {
        try {
            this.logger.log(
                `Finding tickets with requester phone: ${requesterPhone}`
            );
            const { rows: tickets, count: total } =
                await this.ticketModel.findAndCountAll({
                    where: { requester_phone: requesterPhone, project_id },
                    limit: limit,
                    offset: (page - 1) * limit
                    // include: [
                });
            this.logger.log(
                `Found ${tickets.length} tickets with requester phone: ${requesterPhone}`
            );
            const hasNextPage = page * limit < total;
            const hasPrevPage = page > 1;
            return {
                data: tickets,
                page: page,
                limit: limit,
                total: total,
                hasNextPage,
                hasPrevPage,
                totalPages: Math.ceil(total / limit)
            };
        } catch (error) {
            this.handleError('findByRequesterPhone', error);
        }
    }

    private async generateTicketNumber(): Promise<string> {
        try {
            const currentYear = new Date().getFullYear();
            const currentMonth = String(new Date().getMonth() + 1).padStart(
                2,
                '0'
            );

            // Get the count of tickets created this month
            const startOfMonth = new Date(
                currentYear,
                new Date().getMonth(),
                1
            );
            const endOfMonth = new Date(
                currentYear,
                new Date().getMonth() + 1,
                0
            );

            const ticketCount = await this.ticketModel.count({
                where: {
                    createdAt: {
                        [Op.between]: [startOfMonth, endOfMonth]
                    }
                }
            });

            const ticketNumber = `TKT-${currentYear}${currentMonth}-${String(ticketCount + 1).padStart(4, '0')}`;

            // Check if this ticket number already exists (race condition prevention)
            const existingTicket = await this.ticketModel.findOne({
                where: { ticket_number: ticketNumber }
            });

            if (existingTicket) {
                // If exists, add a random suffix
                const randomSuffix = Math.floor(Math.random() * 1000)
                    .toString()
                    .padStart(3, '0');
                return `${ticketNumber}-${randomSuffix}`;
            }

            return ticketNumber;
        } catch (error) {
            this.logger.error('Error generating ticket number', error);
            // Fallback to timestamp-based number
            return `TKT-${Date.now()}`;
        }
    }

    private handleError(context: string, error: any): never {
        this.logger.error(`[${context}] ${error?.message}`, error?.stack);
        throw new InternalServerErrorException(
            `Tickets service error in ${context}: ${error?.message}`
        );
    }
}
