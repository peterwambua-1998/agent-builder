import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CallQueue, QueuePriority, QueueStatus } from '../models/queue.model';
import { QueueSettings } from '../models/queue-settings.model';
import { Call } from '../models/call.model';
import { Contact } from '../models/contact.model';
import { Op } from 'sequelize';
import { Cron, CronExpression } from '@nestjs/schedule';

interface AddToQueueDto {
    callId: string;
    phoneNumber: string;
    contactName?: string;
    priority?: QueuePriority;
    metadata?: Record<string, any>;
}

interface QueueStats {
    totalQueued: number;
    averageWaitTime: number;
    longestWait: number;
    queuedByPriority: {
        high: number;
        medium: number;
        low: number;
    };
}

@Injectable()
export class QueueService {
    constructor(
        @InjectModel(CallQueue)
        private readonly queueModel: typeof CallQueue,

        @InjectModel(QueueSettings)
        private readonly queueSettingsModel: typeof QueueSettings,

        @InjectModel(Call)
        private readonly callModel: typeof Call,

        @InjectModel(Contact)
        private readonly contactModel: typeof Contact,
    ) {}

    // ============ QUEUE MANAGEMENT ============

    /**
     * Add a call to the queue
     */
    async addToQueue(
        dto: AddToQueueDto,
        userId: string,
        projectId: string
    ): Promise<CallQueue> {
        // Check if call exists
        const call = await this.callModel.findOne({
            where: { id: dto.callId, projectId }
        });

        if (!call) {
            throw new NotFoundException('Call not found');
        }

        // Check if call is already in queue
        const existingQueueEntry = await this.queueModel.findOne({
            where: {
                callId: dto.callId,
                status: QueueStatus.QUEUED
            }
        });

        if (existingQueueEntry) {
            throw new BadRequestException('Call is already in queue');
        }

        // Get queue settings
        const settings = await this.getOrCreateSettings(projectId);

        // Check queue size limit
        const currentQueueSize = await this.queueModel.count({
            where: {
                projectId,
                status: QueueStatus.QUEUED
            }
        });

        if (currentQueueSize >= settings.maxQueueSize) {
            throw new BadRequestException('Queue is full');
        }

        // Determine priority
        const priority = await this.determinePriority(
            dto.phoneNumber,
            dto.priority,
            projectId,
            settings
        );

        // Calculate position
        const position = await this.calculatePosition(priority, projectId);

        // Calculate estimated wait time
        const estimatedWait = await this.calculateEstimatedWait(
            position,
            projectId,
            settings
        );

        // Create queue entry
        const queueEntry = await this.queueModel.create({
            callId: dto.callId,
            projectId,
            userId,
            phoneNumber: dto.phoneNumber,
            contactName: dto.contactName,
            priority,
            position,
            estimatedWait,
            status: QueueStatus.QUEUED,
            queuedAt: new Date(),
            metadata: dto.metadata || {}
        });

        // Update positions for other calls
        await this.recalculatePositions(projectId);

        return queueEntry;
    }

    /**
     * Get next call from queue (highest priority, longest wait)
     */
    async getNextCall(projectId: string): Promise<CallQueue | null> {
        const nextCall = await this.queueModel.findOne({
            where: {
                projectId,
                status: QueueStatus.QUEUED
            },
            order: [
                // High priority first
                [
                    this.queueModel.sequelize!.literal(
                        `CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END`
                    ),
                    'ASC'
                ],
                // Then by queue time (FIFO within same priority)
                ['queuedAt', 'ASC']
            ]
        });

        return nextCall;
    }

    /**
     * Assign call to an agent
     */
    async assignCallToAgent(
        queueId: string,
        agentId: string,
        userId: string,
        projectId: string
    ): Promise<CallQueue> {
        const queueEntry = await this.queueModel.findOne({
            where: { id: queueId, projectId }
        });

        if (!queueEntry) {
            throw new NotFoundException('Queue entry not found');
        }

        if (queueEntry.status !== QueueStatus.QUEUED) {
            throw new BadRequestException('Call is not in queued status');
        }

        const waitTime = Math.floor(
            (new Date().getTime() - queueEntry.queuedAt.getTime()) / 1000
        );

        await queueEntry.update({
            status: QueueStatus.ASSIGNED,
            assignedAgentId: agentId,
            assignedAt: new Date(),
            waitTime
        });

        // Recalculate positions for remaining calls
        await this.recalculatePositions(projectId);

        return queueEntry;
    }

    /**
     * Mark call as answered
     */
    async markAsAnswered(
        queueId: string,
        projectId: string
    ): Promise<CallQueue> {
        const queueEntry = await this.queueModel.findOne({
            where: { id: queueId, projectId }
        });

        if (!queueEntry) {
            throw new NotFoundException('Queue entry not found');
        }

        const waitTime = Math.floor(
            (new Date().getTime() - queueEntry.queuedAt.getTime()) / 1000
        );

        await queueEntry.update({
            status: QueueStatus.ANSWERED,
            answeredAt: new Date(),
            waitTime
        });

        // Recalculate positions for remaining calls
        await this.recalculatePositions(projectId);

        return queueEntry;
    }

    /**
     * Remove call from queue
     */
    async removeFromQueue(
        queueId: string,
        reason: string,
        projectId: string
    ): Promise<CallQueue> {
        const queueEntry = await this.queueModel.findOne({
            where: { id: queueId, projectId }
        });

        if (!queueEntry) {
            throw new NotFoundException('Queue entry not found');
        }

        const waitTime = Math.floor(
            (new Date().getTime() - queueEntry.queuedAt.getTime()) / 1000
        );

        await queueEntry.update({
            status: QueueStatus.REMOVED,
            removedAt: new Date(),
            removalReason: reason,
            waitTime
        });

        // Recalculate positions for remaining calls
        await this.recalculatePositions(projectId);

        return queueEntry;
    }

    /**
     * Mark call as abandoned (caller hung up)
     */
    async markAsAbandoned(
        queueId: string,
        projectId: string
    ): Promise<CallQueue> {
        const queueEntry = await this.queueModel.findOne({
            where: { id: queueId, projectId }
        });

        if (!queueEntry) {
            throw new NotFoundException('Queue entry not found');
        }

        const waitTime = Math.floor(
            (new Date().getTime() - queueEntry.queuedAt.getTime()) / 1000
        );

        await queueEntry.update({
            status: QueueStatus.ABANDONED,
            removedAt: new Date(),
            waitTime
        });

        // Recalculate positions for remaining calls
        await this.recalculatePositions(projectId);

        return queueEntry;
    }

    /**
     * Get all queued calls
     */
    async getQueuedCalls(
        projectId: string,
        filters?: {
            priority?: QueuePriority;
            status?: QueueStatus;
        }
    ): Promise<CallQueue[]> {
        const where: any = { projectId };

        if (filters?.priority) {
            where.priority = filters.priority;
        }

        if (filters?.status) {
            where.status = filters.status;
        } else {
            where.status = QueueStatus.QUEUED;
        }

        return this.queueModel.findAll({
            where,
            include: [
                {
                    model: Call,
                    attributes: ['phoneNumber', 'direction', 'status']
                }
            ],
            order: [
                [
                    this.queueModel.sequelize!.literal(
                        `CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END`
                    ),
                    'ASC'
                ],
                ['queuedAt', 'ASC']
            ]
        });
    }

    /**
     * Get queue position for a specific call
     */
    async getQueuePosition(
        callId: string,
        projectId: string
    ): Promise<{ position: number; estimatedWait: number; totalInQueue: number }> {
        const queueEntry = await this.queueModel.findOne({
            where: {
                callId,
                projectId,
                status: QueueStatus.QUEUED
            }
        });

        if (!queueEntry) {
            throw new NotFoundException('Call not found in queue');
        }

        const totalInQueue = await this.queueModel.count({
            where: {
                projectId,
                status: QueueStatus.QUEUED
            }
        });

        return {
            position: queueEntry.position,
            estimatedWait: queueEntry.estimatedWait || 0,
            totalInQueue
        };
    }

    /**
     * Get queue statistics
     */
    async getQueueStats(projectId: string): Promise<QueueStats> {
        const queuedCalls = await this.queueModel.findAll({
            where: {
                projectId,
                status: QueueStatus.QUEUED
            }
        });

        const now = new Date().getTime();
        const waitTimes = queuedCalls.map(call =>
            Math.floor((now - call.queuedAt.getTime()) / 1000)
        );

        const stats: QueueStats = {
            totalQueued: queuedCalls.length,
            averageWaitTime:
                waitTimes.length > 0
                    ? Math.floor(
                          waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length
                      )
                    : 0,
            longestWait: waitTimes.length > 0 ? Math.max(...waitTimes) : 0,
            queuedByPriority: {
                high: queuedCalls.filter(c => c.priority === QueuePriority.HIGH)
                    .length,
                medium: queuedCalls.filter(
                    c => c.priority === QueuePriority.MEDIUM
                ).length,
                low: queuedCalls.filter(c => c.priority === QueuePriority.LOW)
                    .length
            }
        };

        return stats;
    }

    // ============ QUEUE SETTINGS ============

    /**
     * Get or create queue settings for a project
     */
    async getOrCreateSettings(projectId: string): Promise<QueueSettings> {
        let settings = await this.queueSettingsModel.findOne({
            where: { projectId }
        });

        if (!settings) {
            settings = await this.queueSettingsModel.create({
                projectId,
                maxQueueSize: 20,
                maxWaitTime: 600,
                averageHandlingTime: 30,
                priorityRoutingEnabled: true,
                autoAssignEnabled: true,
                callbackEnabled: true,
                callbackThreshold: 180
            });
        }

        return settings;
    }

    /**
     * Update queue settings
     */
    async updateSettings(
        projectId: string,
        updates: Partial<QueueSettings>
    ): Promise<QueueSettings> {
        const settings = await this.getOrCreateSettings(projectId);
        return settings.update(updates);
    }

    // ============ HELPER METHODS ============

    /**
     * Determine priority based on caller history and rules
     */
    private async determinePriority(
        phoneNumber: string,
        requestedPriority: QueuePriority | undefined,
        projectId: string,
        settings: QueueSettings
    ): Promise<QueuePriority> {
        // If priority explicitly requested, use it
        if (requestedPriority) {
            return requestedPriority;
        }

        // Check if caller is a contact
        const contact = await this.contactModel.findOne({
            where: {
                phoneNumber,
                projectId
            }
        });

        // Apply priority rules
        if (contact) {
            const metadata = contact.metadata as any;
            if (metadata?.isVIP) {
                return QueuePriority.HIGH;
            }

            // Check if returning customer
            const previousCalls = await this.callModel.count({
                where: {
                    phoneNumber,
                    projectId,
                    status: 'completed'
                }
            });

            if (previousCalls > 0) {
                return QueuePriority.MEDIUM;
            }
        }

        // Default priority for new callers
        return QueuePriority.LOW;
    }

    /**
     * Calculate position in queue
     */
    private async calculatePosition(
        priority: QueuePriority,
        projectId: string
    ): Promise<number> {
        // Count calls with higher or equal priority that came before
        const priorityWeight = {
            [QueuePriority.HIGH]: 1,
            [QueuePriority.MEDIUM]: 2,
            [QueuePriority.LOW]: 3
        };

        const callsAhead = await this.queueModel.count({
            where: {
                projectId,
                status: QueueStatus.QUEUED,
                [Op.or]: [
                    {
                        priority: {
                            [Op.in]: Object.keys(priorityWeight).filter(
                                p => priorityWeight[p] < priorityWeight[priority]
                            )
                        }
                    }
                ]
            }
        });

        return callsAhead + 1;
    }

    /**
     * Calculate estimated wait time
     */
    private async calculateEstimatedWait(
        position: number,
        projectId: string,
        settings: QueueSettings
    ): Promise<number> {
        if (position === 1) {
            return 0;
        }

        // Estimated wait = position * average handling time
        return (position - 1) * settings.averageHandlingTime;
    }

    /**
     * Recalculate positions for all queued calls
     */
    private async recalculatePositions(projectId: string): Promise<void> {
        const queuedCalls = await this.queueModel.findAll({
            where: {
                projectId,
                status: QueueStatus.QUEUED
            },
            order: [
                [
                    this.queueModel.sequelize!.literal(
                        `CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END`
                    ),
                    'ASC'
                ],
                ['queuedAt', 'ASC']
            ]
        });

        const settings = await this.getOrCreateSettings(projectId);

        for (let i = 0; i < queuedCalls.length; i++) {
            const position = i + 1;
            const estimatedWait = position === 1 ? 0 : (position - 1) * settings.averageHandlingTime;

            await queuedCalls[i].update({
                position,
                estimatedWait
            });
        }
    }

    /**
     * Auto-cleanup timeout calls (runs every minute)
     */
    @Cron(CronExpression.EVERY_MINUTE)
    async cleanupTimeoutCalls(): Promise<void> {
        const projects = await this.queueSettingsModel.findAll();

        for (const projectSettings of projects) {
            const timeoutThreshold = new Date(
                Date.now() - projectSettings.maxWaitTime * 1000
            );

            const timeoutCalls = await this.queueModel.findAll({
                where: {
                    projectId: projectSettings.projectId,
                    status: QueueStatus.QUEUED,
                    queuedAt: {
                        [Op.lt]: timeoutThreshold
                    }
                }
            });

            for (const call of timeoutCalls) {
                const waitTime = Math.floor(
                    (new Date().getTime() - call.queuedAt.getTime()) / 1000
                );

                await call.update({
                    status: QueueStatus.TIMEOUT,
                    removedAt: new Date(),
                    removalReason: 'Maximum wait time exceeded',
                    waitTime
                });
            }

            if (timeoutCalls.length > 0) {
                await this.recalculatePositions(projectSettings.projectId);
            }
        }
    }

    /**
     * Update wait times for all queued calls (runs every 5 seconds)
     */
    @Cron(CronExpression.EVERY_5_SECONDS)
    async updateWaitTimes(): Promise<void> {
        const queuedCalls = await this.queueModel.findAll({
            where: {
                status: QueueStatus.QUEUED
            }
        });

        const now = new Date().getTime();

        for (const call of queuedCalls) {
            const waitTime = Math.floor((now - call.queuedAt.getTime()) / 1000);
            await call.update({ waitTime }, { silent: true });
        }
    }
}