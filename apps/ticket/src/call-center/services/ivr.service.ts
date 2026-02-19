// services/ivr.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { IVRFlow, IVRNode, IVRConnection, IVRNodeType } from '../models/ivr-flow.model';
import { IVRSession, IVRSessionStatus } from '../models/ivr-session.model';
import { Call } from '../models/call.model';
import { QueueService } from './queue.service';
import { IVR_TEMPLATES } from '../config/ivr-templates';
import { Op } from 'sequelize';

interface CreateFlowDto {
    name: string;
    description?: string;
    nodes: IVRNode[];
    connections: IVRConnection[];
    entryPoint: string;
    category?: string;
    settings?: any;
}

interface NavigateDto {
    sessionId: string;
    input: string;
}

@Injectable()
export class IVRService {
    constructor(
        @InjectModel(IVRFlow)
        private readonly ivrFlowModel: typeof IVRFlow,

        @InjectModel(IVRSession)
        private readonly ivrSessionModel: typeof IVRSession,

        @InjectModel(Call)
        private readonly callModel: typeof Call,

        private readonly queueService: QueueService,
    ) {}

    // ============ FLOW MANAGEMENT ============

    /**
     * Create a new IVR flow
     */
    async createFlow(
        dto: CreateFlowDto,
        userId: string,
        projectId: string
    ): Promise<IVRFlow> {
        // Validate flow structure
        this.validateFlow(dto.nodes, dto.connections, dto.entryPoint);

        return this.ivrFlowModel.create({
            ...dto,
            userId,
            projectId,
            isActive: false,
            isDefault: false,
            usageCount: 0
        });
    }

   
/**
 * Create flow from template
 */
async createFlowFromTemplate(
    templateKey: string,  // Changed from templateName
    userId: string,
    projectId: string
): Promise<IVRFlow> {
    const template = IVR_TEMPLATES[templateKey];  // Direct key access instead of name lookup

    if (!template) {
        throw new NotFoundException(`Template "${templateKey}" not found. Available templates: ${Object.keys(IVR_TEMPLATES).join(', ')}`);
    }

    return this.ivrFlowModel.create({
        name: template.name,
        description: template.description,
        nodes: template.nodes,
        connections: template.connections,
        entryPoint: template.entryPoint,
        category: template.category,
        userId,
        projectId,
        isActive: false,
        isDefault: false,
        usageCount: 0
    });
}

    /**
     * Get all flows for a project
     */
    async getFlows(
        projectId: string,
        filters?: {
            category?: string;
            isActive?: boolean;
        }
    ): Promise<IVRFlow[]> {
        const where: any = { projectId };

        if (filters?.category) {
            where.category = filters.category;
        }

        if (filters?.isActive !== undefined) {
            where.isActive = filters.isActive;
        }

        return this.ivrFlowModel.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
    }

    /**
     * Get flow by ID
     */
    async getFlowById(
        id: string,
        projectId: string
    ): Promise<IVRFlow> {
        const flow = await this.ivrFlowModel.findOne({
            where: { id, projectId }
        });

        if (!flow) {
            throw new NotFoundException('IVR flow not found');
        }

        return flow;
    }

    /**
     * Get default flow for project
     */
    async getDefaultFlow(projectId: string): Promise<IVRFlow | null> {
        return this.ivrFlowModel.findOne({
            where: {
                projectId,
                isDefault: true,
                isActive: true
            }
        });
    }

    /**
     * Update flow
     */
    async updateFlow(
        id: string,
        updates: Partial<CreateFlowDto>,
        projectId: string
    ): Promise<IVRFlow> {
        const flow = await this.getFlowById(id, projectId);

        // Validate if nodes/connections are being updated
        if (updates.nodes || updates.connections || updates.entryPoint) {
            const nodes = updates.nodes || flow.nodes;
            const connections = updates.connections || flow.connections;
            const entryPoint = updates.entryPoint || flow.entryPoint;

            this.validateFlow(nodes, connections, entryPoint);
        }

        return flow.update(updates);
    }

    /**
     * Delete flow
     */
    async deleteFlow(
        id: string,
        projectId: string
    ): Promise<void> {
        const flow = await this.getFlowById(id, projectId);

        if (flow.isDefault) {
            throw new BadRequestException('Cannot delete default flow');
        }

        await flow.destroy();
    }

    /**
     * Set as default flow
     */
    async setDefaultFlow(
        id: string,
        projectId: string
    ): Promise<IVRFlow> {
        // Remove default from other flows
        await this.ivrFlowModel.update(
            { isDefault: false },
            { where: { projectId } }
        );

        const flow = await this.getFlowById(id, projectId);
        return flow.update({ isDefault: true, isActive: true });
    }

    /**
     * Toggle flow active status
     */
    async toggleActive(
        id: string,
        projectId: string
    ): Promise<IVRFlow> {
        const flow = await this.getFlowById(id, projectId);
        return flow.update({ isActive: !flow.isActive });
    }

    /**
     * Duplicate flow
     */
    async duplicateFlow(
        id: string,
        userId: string,
        projectId: string
    ): Promise<IVRFlow> {
        const original = await this.getFlowById(id, projectId);

        return this.ivrFlowModel.create({
            name: `${original.name} (Copy)`,
            description: original.description,
            nodes: original.nodes,
            connections: original.connections,
            entryPoint: original.entryPoint,
            category: original.category,
            settings: original.settings,
            userId,
            projectId,
            isActive: false,
            isDefault: false,
            usageCount: 0
        });
    }

    // ============ SESSION MANAGEMENT ============

    /**
     * Start IVR session
     */
    async startSession(
        callId: string,
        flowId: string,
        projectId: string
    ): Promise<IVRSession> {
        const call = await this.callModel.findOne({
            where: { id: callId, projectId }
        });

        if (!call) {
            throw new NotFoundException('Call not found');
        }

        const flow = await this.getFlowById(flowId, projectId);

        if (!flow.isActive) {
            throw new BadRequestException('Flow is not active');
        }

        // Check if session already exists
        const existingSession = await this.ivrSessionModel.findOne({
            where: {
                callId,
                status: IVRSessionStatus.ACTIVE
            }
        });

        if (existingSession) {
            return existingSession;
        }

        // Create new session
        const session = await this.ivrSessionModel.create({
            callId,
            flowId,
            projectId,
            phoneNumber: call.phoneNumber,
            currentNodeId: flow.entryPoint,
            status: IVRSessionStatus.ACTIVE,
            navigationPath: [
                {
                    nodeId: flow.entryPoint,
                    timestamp: new Date()
                }
            ],
            collectedInputs: {},
            invalidInputCount: 0,
            timeoutCount: 0
        });

        // Increment flow usage count
        await flow.update({
            usageCount: flow.usageCount + 1,
            lastUsedAt: new Date()
        });

        return session;
    }

    /**
     * Process DTMF input
     */
    async processDTMF(
        sessionId: string,
        digit: string,
        projectId: string
    ): Promise<{
        success: boolean;
        nextNode?: IVRNode;
        action?: string;
        message?: string;
    }> {
        const session = await this.ivrSessionModel.findOne({
            where: { id: sessionId, projectId }
        });

        if (!session) {
            throw new NotFoundException('Session not found');
        }

        if (session.status !== IVRSessionStatus.ACTIVE) {
            throw new BadRequestException('Session is not active');
        }

        const flow = await this.ivrFlowModel.findByPk(session.flowId);
        if (!flow) {
            throw new NotFoundException('Flow not found');
        }

        const currentNode = flow.nodes.find(n => n.id === session.currentNodeId);
        if (!currentNode) {
            throw new NotFoundException('Current node not found');
        }

        // Check if current node accepts input
        if (currentNode.type !== IVRNodeType.MENU && currentNode.type !== IVRNodeType.GATHER_INPUT) {
            return {
                success: false,
                message: 'Current node does not accept input'
            };
        }

        // Check if input is valid
        if (currentNode.options && !currentNode.options[digit]) {
            await session.update({
                invalidInputCount: session.invalidInputCount + 1
            });

            return {
                success: false,
                message: 'Invalid input'
            };
        }

        // Get next node
        const option = currentNode.options![digit];
        let nextNodeId: string;

        switch (option.action) {
            case 'goto':
                nextNodeId = option.target;
                break;
            case 'transfer':
            case 'queue':
            case 'voicemail':
            case 'callback':
                nextNodeId = option.target;
                break;
            default:
                throw new BadRequestException('Invalid action type');
        }

        const nextNode = flow.nodes.find(n => n.id === nextNodeId);
        if (!nextNode) {
            throw new NotFoundException('Next node not found');
        }

        // Update session
        await session.update({
            currentNodeId: nextNodeId,
            navigationPath: [
                ...session.navigationPath,
                {
                    nodeId: nextNodeId,
                    timestamp: new Date(),
                    input: digit
                }
            ],
            collectedInputs: {
                ...session.collectedInputs,
                [currentNode.id]: digit
            }
        });

        // Execute node action if needed
        await this.executeNodeAction(session, nextNode, projectId);

        return {
            success: true,
            nextNode,
            action: option.action
        };
    }

    /**
     * Handle timeout
     */
    async handleTimeout(
        sessionId: string,
        projectId: string
    ): Promise<void> {
        const session = await this.ivrSessionModel.findOne({
            where: { id: sessionId, projectId }
        });

        if (!session) {
            throw new NotFoundException('Session not found');
        }

        const flow = await this.ivrFlowModel.findByPk(session.flowId);
        if (!flow) {
            throw new NotFoundException('Flow not found');
        }

        const currentNode = flow.nodes.find(n => n.id === session.currentNodeId);
        if (!currentNode) {
            throw new NotFoundException('Current node not found');
        }

        const newTimeoutCount = session.timeoutCount + 1;
        const maxRetries = currentNode.config.retries || 3;

        await session.update({
            timeoutCount: newTimeoutCount
        });

        if (newTimeoutCount >= maxRetries) {
            // End session or transfer to operator
            await this.endSession(
                sessionId,
                projectId,
                IVRSessionStatus.ABANDONED,
                'Max timeouts reached'
            );
        }
    }

    /**
     * Navigate to specific node
     */
    async navigateToNode(
        sessionId: string,
        nodeId: string,
        projectId: string
    ): Promise<IVRSession> {
        const session = await this.ivrSessionModel.findOne({
            where: { id: sessionId, projectId }
        });

        if (!session) {
            throw new NotFoundException('Session not found');
        }

        const flow = await this.ivrFlowModel.findByPk(session.flowId);
        if (!flow) {
            throw new NotFoundException('Flow not found');
        }

        const node = flow.nodes.find(n => n.id === nodeId);
        if (!node) {
            throw new NotFoundException('Node not found in flow');
        }

        return session.update({
            currentNodeId: nodeId,
            navigationPath: [
                ...session.navigationPath,
                {
                    nodeId,
                    timestamp: new Date()
                }
            ]
        });
    }

    /**
     * End IVR session
     */
    async endSession(
        sessionId: string,
        projectId: string,
        status: IVRSessionStatus = IVRSessionStatus.COMPLETED,
        reason?: string
    ): Promise<IVRSession> {
        const session = await this.ivrSessionModel.findOne({
            where: { id: sessionId, projectId }
        });

        if (!session) {
            throw new NotFoundException('Session not found');
        }

        const duration = Math.floor(
            (new Date().getTime() - session.createdAt.getTime()) / 1000
        );

        return session.update({
            status,
            completedAt: new Date(),
            duration,
            endReason: reason
        });
    }

    /**
     * Get session by call ID
     */
    async getSessionByCallId(
        callId: string,
        projectId: string
    ): Promise<IVRSession | null> {
        return this.ivrSessionModel.findOne({
            where: {
                callId,
                projectId,
                status: IVRSessionStatus.ACTIVE
            },
            include: [
                {
                    model: this.ivrFlowModel,
                    as: 'flow'
                }
            ]
        });
    }

    /**
     * Get all sessions for a flow
     */
    async getSessionsByFlow(
        flowId: string,
        projectId: string,
        filters?: {
            status?: IVRSessionStatus;
            startDate?: Date;
            endDate?: Date;
        }
    ): Promise<IVRSession[]> {
        const where: any = { flowId, projectId };

        if (filters?.status) {
            where.status = filters.status;
        }

        if (filters?.startDate || filters?.endDate) {
            where.createdAt = {};
            if (filters.startDate) {
                where.createdAt[Op.gte] = filters.startDate;
            }
            if (filters.endDate) {
                where.createdAt[Op.lte] = filters.endDate;
            }
        }

        return this.ivrSessionModel.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
    }

    // ============ ANALYTICS ============

    /**
     * Get flow analytics
     */
    async getFlowAnalytics(
        flowId: string,
        projectId: string
    ): Promise<any> {
        const sessions = await this.getSessionsByFlow(flowId, projectId);

        const totalSessions = sessions.length;
        const completedSessions = sessions.filter(
            s => s.status === IVRSessionStatus.COMPLETED
        ).length;
        const abandonedSessions = sessions.filter(
            s => s.status === IVRSessionStatus.ABANDONED
        ).length;

        const avgDuration = sessions.length > 0
            ? sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.length
            : 0;

        // Calculate dropoff points
        const dropoffPoints: Record<string, number> = {};
        sessions.forEach(session => {
            if (session.status === IVRSessionStatus.ABANDONED) {
                const lastNode = session.navigationPath[session.navigationPath.length - 1];
                if (lastNode) {
                    dropoffPoints[lastNode.nodeId] = (dropoffPoints[lastNode.nodeId] || 0) + 1;
                }
            }
        });

        // Calculate most used paths
        const pathFrequency: Record<string, number> = {};
        sessions.forEach(session => {
            const path = session.navigationPath.map(p => p.nodeId).join(' -> ');
            pathFrequency[path] = (pathFrequency[path] || 0) + 1;
        });

        return {
            totalSessions,
            completedSessions,
            abandonedSessions,
            completionRate: totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0,
            avgDuration,
            dropoffPoints,
            topPaths: Object.entries(pathFrequency)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([path, count]) => ({ path, count }))
        };
    }

    // ============ BUSINESS HOURS CHECK ============

    /**
     * Check if within business hours
     */
    isWithinBusinessHours(config: IVRNode['config']): boolean {
        if (!config.businessHours) {
            return true;
        }

        const now = new Date();
        const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][now.getDay()];
        const dayConfig = config.businessHours[dayOfWeek];

        if (!dayConfig || !dayConfig.enabled) {
            return false;
        }

        // Check holidays
        if (config.holidays) {
            const today = now.toISOString().split('T')[0];
            const isHoliday = config.holidays.some(h => h.date === today);
            if (isHoliday) {
                return false;
            }
        }

        // Check time range
        const currentTime = now.getHours() * 60 + now.getMinutes();
        const [startHour, startMin] = dayConfig.start.split(':').map(Number);
        const [endHour, endMin] = dayConfig.end.split(':').map(Number);
        const startTime = startHour * 60 + startMin;
        const endTime = endHour * 60 + endMin;

        return currentTime >= startTime && currentTime <= endTime;
    }

    // ============ HELPER METHODS ============

    /**
     * Validate flow structure
     */
    private validateFlow(
        nodes: IVRNode[],
        connections: IVRConnection[],
        entryPoint: string
    ): void {
        if (nodes.length === 0) {
            throw new BadRequestException('Flow must have at least one node');
        }

        const entryNode = nodes.find(n => n.id === entryPoint);
        if (!entryNode) {
            throw new BadRequestException('Entry point node not found');
        }

        // Validate connections
        connections.forEach(conn => {
            const sourceExists = nodes.some(n => n.id === conn.source);
            const targetExists = nodes.some(n => n.id === conn.target);

            if (!sourceExists) {
                throw new BadRequestException(`Source node ${conn.source} not found`);
            }
            if (!targetExists) {
                throw new BadRequestException(`Target node ${conn.target} not found`);
            }
        });
    }

    /**
     * Execute node action
     */
    private async executeNodeAction(
        session: IVRSession,
        node: IVRNode,
        projectId: string
    ): Promise<void> {
        switch (node.type) {
            case IVRNodeType.QUEUE:
                // Add call to queue
                if (node.config.queueId) {
                    try {
                        await this.queueService.addToQueue(
                            {
                                callId: session.callId,
                                phoneNumber: session.phoneNumber,
                                metadata: {
                                    ivrFlowId: session.flowId,
                                    ivrSessionId: session.id
                                }
                            },
                            session.projectId,
                            projectId
                        );
                    } catch (error) {
                        console.error('Error adding to queue:', error);
                    }
                }
                break;

            case IVRNodeType.HOURS_CHECK:
                // Check business hours and navigate accordingly
                const isOpen = this.isWithinBusinessHours(node.config);
                const targetOption = isOpen ? node.options?.['open'] : node.options?.['closed'];

                if (targetOption) {
                    await this.navigateToNode(session.id, targetOption.target, projectId);
                }
                break;

            default:
                // No action needed for other node types
                break;
        }
    }
}