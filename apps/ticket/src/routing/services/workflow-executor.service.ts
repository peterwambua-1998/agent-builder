import { Injectable, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectModel } from '@nestjs/sequelize';
import { WorkflowSyncService } from './workflow-sync.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TicketAIService } from '../../ai/services/ticket-ai.service';
import { Ticket } from '../../tickets/models/ticket.model';
import { ClientProxy } from '@nestjs/microservices';
import { catchError, firstValueFrom, of, timeout } from 'rxjs';
import { ticketStatusEnum } from '../../tickets/enums/ticket-status.enum';

@Injectable()
export class WorkflowExecutorService {
    private readonly logger = new Logger(WorkflowExecutorService.name);

    constructor(
        private workflowSyncService: WorkflowSyncService,
        private httpService: HttpService,
        private eventEmitter: EventEmitter2,
        private aiService: TicketAIService,
        @InjectModel(Ticket)
        private ticketModel: typeof Ticket,
        @Inject('ADMIN_SERVICE')
        private adminClient: ClientProxy,
        @Inject('AUTH_SERVICE')
        private authClient: ClientProxy,
        @Inject('PROJECT_SERVICE')
        private projectClient: ClientProxy
    ) {}

    /**
     * Execute all active workflows for a project on a ticket event
     */
    async executeWorkflows(
        projectId: string,
        ticket: any,
        eventType:
            | 'ticket_created'
            | 'ticket_updated'
            | 'ticket_resolved'
            | 'time_based'
    ): Promise<{
        executed: number;
        successful: number;
        failed: number;
        results: Array<{
            workflowId: string;
            success: boolean;
            error?: string;
        }>;
    }> {
        try {
            this.logger.log(
                `Executing workflows for project ${projectId} on event ${eventType}`
            );

            // Get project details
            const project: any = await firstValueFrom(
                this.projectClient
                    .send('getProject.details', { id: projectId })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to fetch project details for project ${projectId}: ${error.message}`,
                                error
                            );
                            return of({ success: false, data: null });
                        })
                    )
            );

            console.log('project', project);

            if (!project || !project.id) {
                throw new Error(`Project ${projectId} not found`);
            }

            const userId = project.userId;

            // Get all active workflows for the project
            const workflows =
                await this.workflowSyncService.getActiveWorkflows(projectId);

            const results: Array<{
                workflowId: string;
                success: boolean;
                error?: string;
            }> = [];
            let successful = 0;
            let failed = 0;

            for (const workflow of workflows) {
                // Check if workflow has triggers for this event
                const hasTrigger = this.checkWorkflowTriggers(
                    workflow.workflowDefinition,
                    eventType
                );

                if (!hasTrigger) {
                    this.logger.debug(
                        `Workflow ${workflow.id} has no trigger for ${eventType}, skipping`
                    );
                    continue;
                }

                try {
                    // Execute the workflow
                    const success = await this.executeWorkflow(
                        workflow,
                        ticket,
                        eventType,
                        userId
                    );

                    console.log(success);

                    if (success) {
                        successful++;
                        results.push({
                            workflowId: workflow.id,
                            success: true
                        });
                        await this.workflowSyncService.recordExecution(
                            workflow.id,
                            true
                        );
                    } else {
                        failed++;
                        results.push({
                            workflowId: workflow.id,
                            success: false,
                            error: 'Execution failed'
                        });
                        await this.workflowSyncService.recordExecution(
                            workflow.id,
                            false
                        );
                    }
                } catch (error) {
                    failed++;
                    results.push({
                        workflowId: workflow.id,
                        success: false,
                        error: error.message
                    });
                    await this.workflowSyncService.recordExecution(
                        workflow.id,
                        false
                    );
                }
            }

            return {
                executed: results.length,
                successful,
                failed,
                results
            };
        } catch (error) {
            this.logger.error(`Error executing workflows: ${error.message}`);
            throw error;
        }
    }

    /**
     * Check if workflow has a trigger for the given event
     */
    private checkWorkflowTriggers(
        workflowDefinition: any,
        eventType: string
    ): boolean {
        const { nodes } = workflowDefinition;

        // Find trigger nodes
        const triggerNodes = nodes.filter(
            (node: any) => node.type === 'triggerNode'
        );

        // Check if any trigger matches the event
        return triggerNodes.some((node: any) => {
            const triggerType = node.data?.triggerType;
            return this.eventMatchesTrigger(eventType, triggerType);
        });
    }

    /**
     * Map ticket event to trigger type
     */
    private eventMatchesTrigger(
        eventType: string,
        triggerType: string
    ): boolean {
        const eventTriggerMap: Record<string, string[]> = {
            ticket_created: ['ticket_created'],
            ticket_updated: ['ticket_updated'],
            ticket_resolved: ['ticket_updated'], // resolved is a type of update
            time_based: ['time_based']
        };

        return eventTriggerMap[eventType]?.includes(triggerType) || false;
    }

    /**
     * Execute a single workflow
     */
    private async executeWorkflow(
        workflow: any,
        ticket: any,
        eventType: string,
        userId: string
    ): Promise<boolean> {
        try {
            this.logger.log(
                `Executing workflow ${workflow.id} for ticket ${ticket.id}`
            );

            const {
                nodes,
                edges,
                variables: workflowVariables
            } = workflow.workflowDefinition;

            // Find trigger node for this event
            const triggerNode = nodes.find(
                (n: any) =>
                    n.type === 'triggerNode' &&
                    this.eventMatchesTrigger(eventType, n.data?.triggerType)
            );

            if (!triggerNode) {
                return false;
            }

            // Initialize context with system variables, ticket data and workflow configuration
            const context = {
                ticket,
                userId,
                configuration: workflow.configuration || {},
                variables: {
                    ...this.initializeSystemVariables(ticket, workflowVariables)
                }
            };

            await this.executeNode(triggerNode, nodes, edges, context);

            this.logger.log(`Workflow ${workflow.id} executed successfully`);
            return true;
        } catch (error) {
            this.logger.error(`Stack is`, error.stack);
            this.logger.error(`Error executing workflow: ${error.message}`);
            return false;
        }
    }

    /**
     * Initialize system variables based on ticket data
     */
    private initializeSystemVariables(
        ticket: any,
        workflowVariables: any[]
    ): Record<string, any> {
        const systemVariables: Record<string, any> = {};

        console.log('workflowVariable', workflowVariables);

        const hasPriorityVar = workflowVariables.find(
            (v) => v.name === 'has_priority'
        );
        if (hasPriorityVar) {
            systemVariables[hasPriorityVar.id] = !!ticket.priority_id;
        }

        const hasCategoryVar = workflowVariables.find(
            (v) => v.name === 'has_category'
        );
        if (hasCategoryVar) {
            systemVariables[hasCategoryVar.id] = !!ticket.category_id;
        }

        return systemVariables;
    }

    /**
     * Recursively execute nodes in the workflow
     */
    private async executeNode(
        node: any,
        nodes: any[],
        edges: any[],
        context: any
    ): Promise<void> {
        try {
            switch (node.type) {
                case 'triggerNode':
                    await this.executeTriggerNode(node);
                    break;
                case 'conditionNode':
                    // Condition nodes handle their own branching
                    await this.executeConditionNode(
                        node,
                        nodes,
                        edges,
                        context
                    );
                    return; // Don't execute default flow
                case 'actionNode':
                    await this.executeActionNode(node, nodes, edges, context);
                    break;
                case 'integrationNode':
                    await this.executeIntegrationNode(
                        node,
                        nodes,
                        edges,
                        context
                    );
                    break;
                case 'aiNode':
                    await this.executeAINode(node, nodes, edges, context);
                    break;
            }

            // Find connected nodes (skip for condition nodes as they handle branching)
            if (node.type !== 'conditionNode') {
                const connectedEdges = edges.filter(
                    (e: any) => e.source === node.id
                );
                for (const edge of connectedEdges) {
                    const nextNode = nodes.find(
                        (n: any) => n.id === edge.target
                    );
                    if (nextNode) {
                        await this.executeNode(nextNode, nodes, edges, context);
                    }
                }
            }
        } catch (error) {
            this.logger.error(
                `Error executing node ${node.id}: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Execute trigger node
     */
    private async executeTriggerNode(node: any): Promise<void> {
        this.logger.debug(`Executing trigger node: ${node.data?.triggerType}`);
    }

    /**
     * Execute condition node and branch execution
     */
    private async executeConditionNode(
        node: any,
        nodes: any[],
        edges: any[],
        context: any
    ): Promise<void> {
        this.logger.debug(`Executing condition node ${node.id}`);
        const { ifCondition, elseIfConditions = [] } = node.data;

        let branchTaken = false;

        // Evaluate IF condition
        if (this.evaluateSingleCondition(ifCondition, context)) {
            this.logger.debug(`IF condition met for node ${node.id}`);
            await this.executeBranch(node.id, 'if', nodes, edges, context);
            branchTaken = true;
        }
        // Evaluate ELSE IF conditions
        else {
            for (let i = 0; i < elseIfConditions.length; i++) {
                if (
                    this.evaluateSingleCondition(elseIfConditions[i], context)
                ) {
                    this.logger.debug(
                        `ELSE IF #${i} condition met for node ${node.id}`
                    );
                    await this.executeBranch(
                        node.id,
                        `elseif-${i}`,
                        nodes,
                        edges,
                        context
                    );
                    branchTaken = true;
                    break; // Exit after first met condition
                }
            }
        }

        // Evaluate ELSE branch if no other branch was taken
        if (!branchTaken) {
            this.logger.debug(
                `No IF/ELSE IF conditions met, executing ELSE branch for node ${node.id}`
            );
            await this.executeBranch(node.id, 'else', nodes, edges, context);
        }
    }

    private async executeBranch(
        sourceNodeId: string,
        sourceHandle: string,
        nodes: any[],
        edges: any[],
        context: any
    ): Promise<void> {
        const edge = edges.find(
            (e) => e.source === sourceNodeId && e.sourceHandle === sourceHandle
        );

        if (edge) {
            const nextNode = nodes.find((n) => n.id === edge.target);

            if (nextNode) {
                await this.executeNode(nextNode, nodes, edges, context);
            }
        }
    }

    private getConditionValue(
        value: any,
        type: 'variable' | 'input' | 'ticket_field',
        context: any
    ): any {
        if (type === 'input') {
            return value;
        }
        if (type === 'ticket_field') {
            return this.getNestedValue(context.ticket, value);
        }
        // It's a variable, so get it from context.ticket or context.variables
        return (
            this.getNestedValue(context, value) ??
            this.getNestedValue(context.variables, value)
        );
    }

    /**
     * Execute action node
     */
    private async executeActionNode(
        node: any,
        _nodes: any[],
        _edges: any[],
        context: any
    ): Promise<void> {
        this.logger.debug(`Executing action: ${node.data?.actionType}`);

        const { actionType, ...config } = node.data || {};

        console.log(actionType, context);

        switch (actionType) {
            case 'assign_agent':
                await this.executeAssignAgentAction(config, context);
                break;
            case 'set_priority':
                await this.executeSetPriorityAction(config, context);
                break;
            case 'set_status':
                await this.executeSetStatusAction(config, context);
                break;
            case 'change_status':
                await this.executeChangeStatusAction(config, context);
                break;
            case 'add_tag':
                await this.executeAddTagAction(config, context);
                break;
            case 'send_notification':
                await this.executeSendNotificationAction(config, context);
                break;
            case 'escalate':
                await this.executeEscalateAction(config, context);
                break;
            default:
                this.logger.warn(`Unknown action type: ${actionType}`);
        }
    }

    /**
     * Execute integration node
     */
    private async executeIntegrationNode(
        node: any,
        _nodes: any[],
        _edges: any[],
        context: any
    ): Promise<void> {
        this.logger.debug(
            `Executing integration: ${node.data?.integrationType}`
        );

        const { integrationType, ...config } = node.data || {};

        switch (integrationType) {
            case 'external_api':
                await this.executeExternalAPIIntegration(config, context);
                break;
            case 'send_email':
                await this.executeSendEmailIntegration(config, context);
                break;
            case 'slack_message':
                await this.executeSlackIntegration(config, context);
                break;
            default:
                this.logger.warn(
                    `Unknown integration type: ${integrationType}`
                );
        }
    }

    /**
     * Execute AI node
     */
    private async executeAINode(
        node: any,
        _nodes: any[],
        _edges: any[],
        context: any
    ): Promise<void> {
        this.logger.debug(`Executing AI action: ${node.data?.aiNodeType}`);

        const { aiNodeType, ...config } = node.data || {};

        switch (aiNodeType) {
            case 'sentiment_analysis':
                await this.executeSentimentAnalysis(config, context);
                break;
            case 'categorize':
                await this.executeCategorize(config, context);
                break;
            case 'generate_response':
                await this.executeGenerateResponse(config, context);
                break;
            case 'extract_keywords':
                await this.executeExtractKeywords(config, context);
                break;
            default:
                this.logger.warn(`Unknown AI node type: ${aiNodeType}`);
        }
    }

    // ============= Action Node Implementations =============

    /**
     * Assign ticket to agent
     */
    private async executeAssignAgentAction(
        config: any,
        context: any
    ): Promise<void> {
        try {
            this.logger.log(
                `AI: Determining best agent for ticket ${context.ticket.id}`
            );

            const projectId = context.ticket.project_id;
            if (!projectId) {
                this.logger.warn(
                    'Project ID is missing from the ticket context.'
                );
                return;
            }

            // 1. Get all available agents for the project from auth service
            const agents = await firstValueFrom(
                this.authClient.send('members.findAll.ByProjectId', {
                    projectId
                })
            );

            if (!agents || agents.length === 0) {
                this.logger.warn('No agents found to assign the ticket.');
                return;
            }

            // 2. Score agents based on expertise, workload, and status
            const scoredAgents = agents.map((agent) => {
                let score = 0;

                // a. Availability (must be active)
                if (!agent.isActive) {
                    return { ...agent, score: -1 }; // Disqualify
                }

                // b. Expertise match (using domainKnowledge and proficiencyLevel)
                if (
                    agent.domainKnowledge &&
                    context.ticket.category_id &&
                    agent.domainKnowledge.includes(context.ticket.category_id)
                ) {
                    score += 50;
                }

                switch (agent.proficiencyLevel) {
                    case 'expert':
                        score += 30;
                        break;
                    case 'advanced':
                        score += 20;
                        break;
                    case 'intermediate':
                        score += 10;
                        break;
                    default:
                        break;
                }

                // c. Workload (lower is better, assuming a 'currentLoad' property)
                const workload = agent.currentLoad || 0;
                score -= workload * 5; // Penalize for higher workload

                return { ...agent, score };
            });

            // 3. Filter out disqualified agents and sort by score
            const bestAgent = scoredAgents
                .filter((agent) => agent.score >= 0)
                .sort((a, b) => b.score - a.score)[0];

            if (!bestAgent) {
                this.logger.warn('No suitable agent found for assignment.');
                return;
            }

            // 4. Assign ticket to the best agent
            const { id: agentId, firstName, lastName } = bestAgent;
            const agentName = `${firstName} ${lastName}`;

            const ticket = await this.ticketModel.findByPk(context.ticket.id);
            if (!ticket) {
                this.logger.warn(
                    `Ticket ${context.ticket.id} not found for agent assignment`
                );
                return;
            }

            const assignedTo = {
                id: agentId,
                name: agentName || 'Unknown Agent'
            };

            await this.ticketModel.update(
                { assigned_to: assignedTo },
                { where: { id: context.ticket.id } }
            );

            // Update context
            context.ticket.assigned_to = assignedTo;

            this.logger.log(
                `Action: Assigned ticket ${context.ticket.id} to agent ${agentId} based on AI recommendation`
            );

            // Send notification via admin service
            try {
                this.adminClient.emit('notifications.create', {
                    createNotificationDto: {
                        projectId: ticket.project_id,
                        userId: ticket.user_id,
                        memberId: agentId,
                        type: 'TICKET_ASSIGNED',
                        title: `Ticket Assigned: ${ticket.subject}`,
                        message: `Hi ${agentName || 'Agent'}, you have been assigned to ticket "${ticket.subject}" via automation.`,
                        relatedEntityId: ticket.id,
                        actionUrl: `/tickets/${ticket.id}`,
                        metadata: {
                            ticketId: ticket.id,
                            assignedBy: 'workflow_automation'
                        }
                    },
                    userId: agentId
                });

                this.logger.log(
                    `Notification sent for automated ticket assignment to ${agentId}`
                );
            } catch (notificationError) {
                this.logger.error(
                    `Failed to send ticket assignment notification: ${notificationError.message}`
                );
            }

            // Emit event for other listeners
            this.eventEmitter.emit('ticket.assigned', {
                ticketId: context.ticket.id,
                agentId,
                automated: true
            });
        } catch (error) {
            this.logger.error(
                `Error in executeAssignAgentAction: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Set ticket priority
     */
    private async executeSetPriorityAction(
        config: any,
        context: any
    ): Promise<void> {
        try {
            this.logger.log(
                `AI: Determining priority for ticket ${context.ticket.id}`
            );

            const result = await this.aiService.analyzeTicket({
                ticketId: context.ticket.id,
                projectId: context.ticket.project_id || 'unknown',
                ticketContent: context.ticket,
                operation: 'determine_priority',
                userId: context.userId
            });

            const priority = result.result.priority;

            // Update ticket priority in database
            await this.ticketModel.update(
                { priority_id: priority },
                { where: { id: context.ticket.id } }
            );

            // Update context
            context.ticket.priority_id = priority;

            this.logger.log(
                `Action: Set ticket ${context.ticket.id} priority to ${priority}`
            );

            this.eventEmitter.emit('ticket.priorityChanged', {
                ticketId: context.ticket.id,
                priority,
                automated: true
            });
        } catch (error) {
            this.logger.error(
                `Error in executeSetPriorityAction: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Set ticket status
     */
    private async executeSetStatusAction(
        config: any,
        context: any
    ): Promise<void> {
        try {
            this.logger.log(
                `AI: Determining status for ticket ${context.ticket.id}`
            );

            const result = await this.aiService.analyzeTicket({
                ticketId: context.ticket.id,
                projectId: context.ticket.project_id || 'unknown',
                ticketContent: context.ticket, // Pass the entire ticket object
                operation: 'should_resolve',
                userId: context.userId
            });

            const shouldResolve = result.result.resolve;

            if (shouldResolve) {
                const status = ticketStatusEnum.RESOLVED;
                // Update ticket status in database
                await this.ticketModel.update(
                    { status_id: status },
                    { where: { id: context.ticket.id } }
                );

                // Update context
                context.ticket.status_id = status;

                this.logger.log(
                    `Action: Set ticket ${context.ticket.id} status to ${status}`
                );

                this.eventEmitter.emit('ticket.statusChanged', {
                    ticketId: context.ticket.id,
                    status,
                    automated: true
                });
            } else {
                this.logger.log(
                    `AI determined that ticket ${context.ticket.id} should not be resolved yet.`
                );
            }
        } catch (error) {
            this.logger.error(
                `Error in executeSetStatusAction: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Change ticket status to subscriber-defined status
     */
    private async executeChangeStatusAction(
        config: any,
        context: any
    ): Promise<void> {
        try {
            const statusId = context.configuration?.staleTicketStatusId;

            if (!statusId) {
                this.logger.warn(
                    `Change Status action failed: No subscriber-defined status found in configuration.`
                );
                return;
            }

            await this.ticketModel.update(
                { status_id: statusId },
                { where: { id: context.ticket.id } }
            );

            // Update context
            context.ticket.status_id = statusId;

            this.logger.log(
                `Action: Changed ticket ${context.ticket.id} status to ${statusId} (subscriber-defined)`
            );

            this.eventEmitter.emit('ticket.statusChanged', {
                ticketId: context.ticket.id,
                status: statusId,
                automated: true
            });
        } catch (error) {
            this.logger.error(
                `Error in executeChangeStatusAction: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Add tag to ticket
     */
    private async executeAddTagAction(
        config: any,
        context: any
    ): Promise<void> {
        const { tag } = config;
        if (!tag) {
            this.logger.warn('add_tag action missing tag');
            return;
        }

        if (!context.ticket.tags) {
            context.ticket.tags = [];
        }

        if (!context.ticket.tags.includes(tag)) {
            context.ticket.tags.push(tag);
        }

        this.logger.log(
            `Action: Added tag '${tag}' to ticket ${context.ticket.id}`
        );

        this.eventEmitter.emit('ticket.tagAdded', {
            ticketId: context.ticket.id,
            tag
        });
    }

    /**
     * Send notification
     */
    private async executeSendNotificationAction(
        config: any,
        context: any
    ): Promise<void> {
        const { notificationType, message, recipientId } = config;

        this.logger.log(
            `Action: Sending ${notificationType} notification for ticket ${context.ticket.id}`
        );

        this.eventEmitter.emit('notification.send', {
            ticketId: context.ticket.id,
            type: notificationType,
            message,
            recipientId
        });
    }

    /**
     * Escalate ticket
     */
    private async executeEscalateAction(
        config: any,
        context: any
    ): Promise<void> {
        const { targetLevel, supervisorId } = config;

        context.ticket.escalated = true;
        context.ticket.escalationLevel = targetLevel || 1;
        context.ticket.escalatedAt = new Date();

        if (supervisorId) {
            context.ticket.assignedTo = supervisorId;
        }

        this.logger.log(
            `Action: Escalated ticket ${context.ticket.id} to level ${targetLevel}`
        );

        this.eventEmitter.emit('ticket.escalated', {
            ticketId: context.ticket.id,
            escalationLevel: targetLevel,
            supervisorId
        });
    }

    // ============= Integration Node Implementations =============

    /**
     * Execute external API call
     */
    private async executeExternalAPIIntegration(
        config: any,
        context: any
    ): Promise<void> {
        const { apiUrl, method = 'POST', headers = {}, bodyTemplate } = config;

        if (!apiUrl) {
            this.logger.warn('external_api integration missing apiUrl');
            return;
        }

        try {
            // Build request body from template
            const body = this.interpolateTemplate(bodyTemplate, context);

            this.logger.log(`Integration: Calling external API ${apiUrl}`);

            const response = await firstValueFrom(
                this.httpService.request({
                    url: apiUrl,
                    method: method.toUpperCase(),
                    headers,
                    data: body,
                    timeout: 30000
                })
            );

            context.variables = context.variables || {};
            context.variables[`api_response_${Date.now()}`] = response.data;

            this.logger.log(
                `Integration: External API call successful, status: ${response.status}`
            );

            this.eventEmitter.emit('integration.apiCalled', {
                ticketId: context.ticket.id,
                apiUrl,
                status: response.status
            });
        } catch (error) {
            this.logger.error(
                `Integration: External API call failed: ${error.message}`
            );

            this.eventEmitter.emit('integration.apiFailed', {
                ticketId: context.ticket.id,
                apiUrl,
                error: error.message
            });
        }
    }

    /**
     * Send email integration
     */
    private async executeSendEmailIntegration(
        config: any,
        context: any
    ): Promise<void> {
        const { to, subject, template, variables } = config;

        if (!to || !subject) {
            this.logger.warn('send_email integration missing required fields');
            return;
        }

        this.logger.log(
            `Integration: Sending email to ${to} with subject '${subject}'`
        );

        // Interpolate template with context and variables
        const interpolatedTemplate = this.interpolateTemplate(template, {
            ...context,
            ...variables
        });

        this.eventEmitter.emit('email.send', {
            ticketId: context.ticket.id,
            to,
            subject,
            body: interpolatedTemplate,
            template
        });
    }

    /**
     * Send Slack message integration
     */
    private async executeSlackIntegration(
        config: any,
        context: any
    ): Promise<void> {
        const { channelId, messageTemplate, attachments } = config;

        if (!channelId) {
            this.logger.warn('slack_message integration missing channelId');
            return;
        }

        this.logger.log(
            `Integration: Sending Slack message to channel ${channelId}`
        );

        const interpolatedMessage = this.interpolateTemplate(
            messageTemplate,
            context
        );

        this.eventEmitter.emit('slack.message', {
            ticketId: context.ticket.id,
            channelId,
            message: interpolatedMessage,
            attachments
        });
    }

    // ============= AI Node Implementations =============

    /**
     * Sentiment analysis using LangChain AI
     */
    private async executeSentimentAnalysis(
        config: any,
        context: any
    ): Promise<void> {
        const { inputField = 'description' } = config;

        const inputText = context.ticket;

        try {
            this.logger.log(
                `AI: Running sentiment analysis on ticket ${context.ticket.id}`
            );

            const result = await this.aiService.analyzeTicket({
                ticketId: context.ticket.id,
                projectId: context.projectId || 'unknown',
                ticketContent: context.ticket,
                operation: 'sentiment_analysis',
                userId: context.userId
            });

            // Store result in context
            context.variables = context.variables || {};
            context.variables[`sentiment_${Date.now()}`] = result.result;

            this.eventEmitter.emit('ai.sentimentAnalyzed', {
                ticketId: context.ticket.id,
                sentiment: result.result.sentiment,
                score: result.result.score
            });
        } catch (error) {
            this.logger.error(`Error in sentiment analysis: ${error.message}`);
            this.eventEmitter.emit('ai.error', {
                ticketId: context.ticket.id,
                operation: 'sentiment_analysis',
                error: error.message
            });
        }
    }

    /**
     * Categorize ticket using LangChain AI
     */
    private async executeCategorize(config: any, context: any): Promise<void> {
        try {
            this.logger.log(`AI: Categorizing ticket ${context.ticket.id}`);

            const result = await this.aiService.analyzeTicket({
                ticketId: context.ticket.id,
                projectId: context.projectId || 'unknown',
                ticketContent: context.ticket,
                operation: 'categorize',
                userId: context.userId
            });

            context.variables = context.variables || {};
            context.variables[`category_${Date.now()}`] = result.result;

            this.eventEmitter.emit('ai.categorized', {
                ticketId: context.ticket.id,
                category: result.result.category,
                confidence: result.result.confidence
            });
        } catch (error) {
            this.logger.error(`Error in categorization: ${error.message}`);
            this.eventEmitter.emit('ai.error', {
                ticketId: context.ticket.id,
                operation: 'categorize',
                error: error.message
            });
        }
    }

    /**
     * Generate AI response using LangChain
     */
    private async executeGenerateResponse(
        config: any,
        context: any
    ): Promise<void> {
        try {
            this.logger.log(
                `AI: Generating response for ticket ${context.ticket.id}`
            );

            const result = await this.aiService.analyzeTicket({
                ticketId: context.ticket.id,
                projectId: context.projectId || 'unknown',
                ticketContent: context.ticket,
                operation: 'generate_response',
                context: context.ticket,
                userId: context.userId
            });

            context.variables = context.variables || {};
            context.variables[`generated_response_${Date.now()}`] =
                result.result;

            this.eventEmitter.emit('ai.responseGenerated', {
                ticketId: context.ticket.id,
                response: result.result.response,
                tone: result.result.tone,
                suggestedActions: result.result.suggestedActions
            });
        } catch (error) {
            this.logger.error(`Error generating response: ${error.message}`);
            this.eventEmitter.emit('ai.error', {
                ticketId: context.ticket.id,
                operation: 'generate_response',
                error: error.message
            });
        }
    }

    /**
     * Extract keywords using LangChain AI
     */
    private async executeExtractKeywords(
        config: any,
        context: any
    ): Promise<void> {
        try {
            this.logger.log(
                `AI: Extracting keywords from ticket ${context.ticket.id}`
            );

            const result = await this.aiService.analyzeTicket({
                ticketId: context.ticket.id,
                projectId: context.projectId || 'unknown',
                ticketContent: context.ticket,
                operation: 'extract_keywords',
                userId: context.userId
            });

            context.variables = context.variables || {};
            context.variables[`keywords_${Date.now()}`] = result.result;

            this.eventEmitter.emit('ai.keywordsExtracted', {
                ticketId: context.ticket.id,
                keywords: result.result.keywords,
                topics: result.result.topics
            });
        } catch (error) {
            this.logger.error(`Error extracting keywords: ${error.message}`);
            this.eventEmitter.emit('ai.error', {
                ticketId: context.ticket.id,
                operation: 'extract_keywords',
                error: error.message
            });
        }
    }

    // ============= Helper Methods =============
    private evaluateSingleCondition(condition: any, context: any): boolean {
        const { field, fieldType, operator, comparisonValue, valueType } =
            condition;

        const leftValue = this.getConditionValue(field, fieldType, context);
        const rightValue = this.getConditionValue(
            comparisonValue,
            valueType,
            context
        );

        this.logger.debug(
            `Evaluating condition: ${leftValue} ${operator} ${rightValue}`
        );

        return this.evaluateCondition(leftValue, operator, rightValue);
    }
    /**
     * Evaluate condition
     */
    private evaluateCondition(
        fieldValue: any,
        operator: string,
        expectedValue: any
    ): boolean {
        switch (operator) {
            case 'equals':
                return fieldValue === expectedValue;
            case 'not_equals':
                return fieldValue !== expectedValue;
            case 'contains':
                return String(fieldValue).includes(String(expectedValue));
            case 'not_contains':
                return !String(fieldValue).includes(String(expectedValue));
            case 'greater_than':
                return Number(fieldValue) > Number(expectedValue);
            case 'less_than':
                return Number(fieldValue) < Number(expectedValue);
            case 'greater_than_or_equal':
                return Number(fieldValue) >= Number(expectedValue);
            case 'less_than_or_equal':
                return Number(fieldValue) <= Number(expectedValue);
            case 'is_empty':
                return (
                    !fieldValue || fieldValue === '' || fieldValue.length === 0
                );
            case 'is_not_empty':
                return fieldValue && fieldValue !== '' && fieldValue.length > 0;
            case 'in_array':
                return (
                    Array.isArray(expectedValue) &&
                    expectedValue.includes(fieldValue)
                );
            case 'not_in_array':
                return (
                    !Array.isArray(expectedValue) ||
                    !expectedValue.includes(fieldValue)
                );
            default:
                this.logger.warn(`Unknown operator: ${operator}`);
                return false;
        }
    }

    /**
     * Interpolate template with context variables
     */
    private interpolateTemplate(template: string, context: any): string {
        if (!template) return '';

        let result = template;

        // Replace variables in format {{variable.path}}
        const matches = template.match(/\{\{[\w.]+\}\}/g) || [];

        for (const match of matches) {
            const path = match.slice(2, -2); // Remove {{ and }}
            const value = this.getNestedValue(context, path);

            if (value !== undefined) {
                result = result.replace(match, String(value));
            }
        }

        return result;
    }

    /**
     * Get nested value from object using dot notation
     */
    private getNestedValue(obj: any, path: string): any {
        if (obj && typeof obj === 'object' && path in obj) {
            return obj[path];
        }

        const parts = path.split('.');
        let result = obj;

        for (const part of parts) {
            if (result && typeof result === 'object') {
                result = result[part];
            } else {
                return undefined;
            }
        }

        return result;
    }
}
