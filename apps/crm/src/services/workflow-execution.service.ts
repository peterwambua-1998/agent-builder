import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WorkflowSyncService } from './workflow-sync.service';
import { HttpService } from '@nestjs/axios';
import { Lead, LeadCategory } from '../models/lead.model';
import { LeadFollowUp, FollowUpStatus, FollowUpPriority, FollowUpChannel } from '../models/lead-follow-up.model';
import { ClientProxy } from '@nestjs/microservices';
import { catchError, firstValueFrom, of, timeout } from 'rxjs';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { LeadAssignmentService } from './lead-assignment.service';

@Injectable()
export class WorkflowExecutionService {
    private readonly logger = new Logger(WorkflowExecutionService.name);

    constructor(
        @InjectModel(Lead)
        private leadModel: typeof Lead,
        @InjectModel(LeadFollowUp)
        private leadFollowUpModel: typeof LeadFollowUp,
        private workflowSyncService: WorkflowSyncService,
        private httpService: HttpService,
        private eventEmitter: EventEmitter2,
        private leadAssignmentService: LeadAssignmentService,
        @Inject('ADMIN_SERVICE')
        private adminClient: ClientProxy,
        @Inject('AUTH_SERVICE')
        private authClient: ClientProxy,
        @Inject('PROJECT_SERVICE')
        private projectClient: ClientProxy
    ) { }

    async executeWorkflows(projectId: string, lead: any, eventType: 'lead_created') {
        try {
            this.logger.log(`Executing workflows for projectId ${projectId} on event ${eventType}`);

            const project: any = await firstValueFrom(
                this.projectClient.send('getProject.details', { id: projectId })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to fetch project ${projectId}`
                            );
                            return of({ success: false, data: null });
                        })
                    )
            );

            if (!project || !project.id) {
                throw new Error(`Project ${projectId} not found`);
            }

            const userId = project.userId;

            const workflows = await this.workflowSyncService.getActiveWorkflows(
                projectId
            );

            const results: Array<{
                workflowId: string;
                success: boolean,
                error?: string
            }> = [];

            let successful = 0;
            let failed = 0;

            for (const workflow of workflows) {
                // check if workflow has triggers for this event 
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
                        lead,
                        eventType,
                        userId
                    );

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
     * Map event to trigger type
     */
    private eventMatchesTrigger(
        eventType: string,
        triggerType: string
    ): boolean {
        const eventTriggerMap: Record<string, string[]> = {
            lead_created: ['lead_created'],
        };

        return eventTriggerMap[eventType]?.includes(triggerType) || false;
    }

    /**
     * Execute a single workflow
     */
    private async executeWorkflow(
        workflow: any,
        lead: any,
        eventType: string,
        userId: string
    ): Promise<boolean> {
        try {
            this.logger.log(
                `Executing workflow ${workflow.id} for lead ${lead.id}`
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

            // Initialize context
            const context = {
                lead,
                userId,
                configuration: workflow.configuration || {},
                variables: {
                    ...this.initializeSystemVariables(lead, workflowVariables)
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

    private initializeSystemVariables(
        lead: any,
        workflowVariables: any[]
    ): Record<string, any> {
        const systemVariables: Record<string, any> = {};
        // Add specific system variables if needed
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
                    this.logger.debug(`Executing trigger node: ${node.data?.triggerType}`);
                    break;
                case 'conditionNode':
                    await this.executeConditionNode(
                        node,
                        nodes,
                        edges,
                        context
                    );
                    return; // Condition nodes handle branching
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
            }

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
     * Execute condition node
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

        if (this.evaluateSingleCondition(ifCondition, context)) {
            this.logger.debug(`IF condition met for node ${node.id}`);
            await this.executeBranch(node.id, 'if', nodes, edges, context);
            branchTaken = true;
        } else {
            for (let i = 0; i < elseIfConditions.length; i++) {
                if (this.evaluateSingleCondition(elseIfConditions[i], context)) {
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
                    break;
                }
            }
        }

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

    private evaluateSingleCondition(condition: any, context: any): boolean {
        const { field, fieldType, operator, comparisonValue, valueType } = condition;
        const leftValue = this.getConditionValue(field, fieldType, context);
        const rightValue = this.getConditionValue(comparisonValue, valueType, context);

        console.log('values ====', {field,fieldType,operator, comparisonValue, valueType})
        console.log('context ====', context);

        this.logger.debug(`Evaluating condition: ${leftValue} ${operator} ${rightValue}`);
        return this.evaluateCondition(leftValue, operator, rightValue);
    }

    private getConditionValue(
        value: any,
        type: 'variable' | 'input' | 'lead_field',
        context: any
    ): any {
        console.log('context', context);    
        console.log('value', value);    

        if (type === 'input') return value;
        if (type === 'lead_field') return this.getNestedValue(context.lead, value);
        return this.getNestedValue(context, value) ?? this.getNestedValue(context.variables, value);
    }

    private evaluateCondition(fieldValue: any, operator: string, expectedValue: any): boolean {
        switch (operator) {
            case 'equals': return fieldValue == expectedValue;
            case 'not_equals': return fieldValue != expectedValue;
            case 'contains': return String(fieldValue).includes(String(expectedValue));
            case 'not_contains': return !String(fieldValue).includes(String(expectedValue));
            case 'greater_than': return Number(fieldValue) > Number(expectedValue);
            case 'less_than': return Number(fieldValue) < Number(expectedValue);
            case 'greater_than_or_equal': return Number(fieldValue) >= Number(expectedValue);
            case 'less_than_or_equal': return Number(fieldValue) <= Number(expectedValue);
            case 'is_empty': return !fieldValue || fieldValue === '' || fieldValue.length === 0;
            case 'is_not_empty': return fieldValue && fieldValue !== '' && fieldValue.length > 0;
            case 'in_array': return Array.isArray(expectedValue) && expectedValue.includes(fieldValue);
            case 'not_in_array': return !Array.isArray(expectedValue) || !expectedValue.includes(fieldValue);
            default:
                this.logger.warn(`Unknown operator: ${operator}`);
                return false;
        }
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

        switch (actionType) {
            case 'assign_agent':
                await this.executeAssignAgentAction(config, context);
                break;
            case 'calculate_lead_score':
                await this.executeCalculateLeadScoreAction(config, context);
                break;
            case 'categorize_lead':
                await this.executeCategorizeLeadAction(config, context);
                break;
            case 'lead_follow_up':
                await this.executeLeadFollowUpAction(config, context);
                break;
            default:
                this.logger.warn(`Unknown action type: ${actionType}`);
        }
    }

    // ============= Action Implementations =============

    private async executeAssignAgentAction(config: any, context: any): Promise<void> {
        try {
            this.logger.log(`Determining best agent for lead ${context.lead.id}`);
            const projectId = context.lead.projectId;
            if (!projectId) return;

            // Determine department based on category
            let department = 'Marketing'; // Default to Marketing (WARM/COLD)
            if (context.lead.category === 'HOT') {
                department = 'Sales';
            }

            // Use LeadAssignmentService to pick agent via round robin
            const agentId = await this.leadAssignmentService.getRoundRobinMember(projectId, department);

            if (!agentId) {
                this.logger.warn(`No active agent found in ${department} department to assign the lead.`);
                return;
            }

            // Use LeadAssignmentService to perform the assignment (update DB, notify, emit event)
            await this.leadAssignmentService.assignLeadToMember(
                context.lead,
                agentId,
                'workflow_automation'
            );

            context.lead.assignedTo = agentId;
            this.logger.log(`Action: Assigned lead ${context.lead.id} to agent ${agentId} (${department})`);

        } catch (error) {
            this.logger.error(`Error in executeAssignAgentAction: ${error.message}`);
            throw error;
        }
    }

    private async executeCalculateLeadScoreAction(config: any, context: any): Promise<void> {
        try {
            const lead = context.lead;
            const scores = {
                budget: 0,
                authority: 0,
                need: 0,
                timeline: 0
            };

            // Budget scoring
            switch (lead.budget) {
                case 'Allocated': scores.budget = 100; break;
                case 'Under Consideration': scores.budget = 60; break;
                case 'Not Allocated': scores.budget = 20; break;
            }

            // Authority scoring
            switch (lead.authority) {
                case 'Decision Maker': scores.authority = 100; break;
                case 'Approver': scores.authority = 80; break;
                case 'Influencer': scores.authority = 60; break;
                case 'End User': scores.authority = 40; break;
                case 'Unknown': scores.authority = 20; break;
            }

            // Need scoring
            switch (lead.need) {
                case 'Critical': scores.need = 100; break;
                case 'High': scores.need = 80; break;
                case 'Medium': scores.need = 60; break;
                case 'Low': scores.need = 40; break;
                case 'Unknown': scores.need = 20; break;
            }

            // Timeline scoring
            switch (lead.timeline) {
                case 'Immediate(<Month)': scores.timeline = 100; break;
                case '1-3Months': scores.timeline = 80; break;
                case '3-6Months': scores.timeline = 60; break;
                case '6-12Months': scores.timeline = 40; break;
                case 'Unknown': scores.timeline = 20; break;
            }

            // Calculate weighted overall score
            const weights = {
                budget: 0.3,
                authority: 0.25,
                need: 0.25,
                timeline: 0.2
            };

            const overallScore = Math.round(
                scores.budget * weights.budget +
                scores.authority * weights.authority +
                scores.need * weights.need +
                scores.timeline * weights.timeline
            );

            await this.leadModel.update(
                { score: overallScore },
                { where: { id: context.lead.id } }
            );

            context.lead.score = overallScore;
            this.logger.log(`Action: Updated lead ${context.lead.id} score to ${overallScore} (BANT)`);
            
            this.eventEmitter.emit('lead.scoreChanged', {
                leadId: context.lead.id,
                score: overallScore
            });

        } catch (error) {
            this.logger.error(`Error in executeCalculateLeadScoreAction: ${error.message}`);
            throw error;
        }
    }

    private async executeCategorizeLeadAction(config: any, context: any): Promise<void> {
        try {
            const score = context.lead.score || 0;
            let category: LeadCategory;

            // Categorize based on score (Matching LeadService.categorizeLead)
            if (score >= 70) {
                category = LeadCategory.HOT;
            } else if (score >= 40) {
                category = LeadCategory.WARM;
            } else {
                category = LeadCategory.COLD;
            }

            await this.leadModel.update(
                { category: category },
                { where: { id: context.lead.id } }
            );

            context.lead.category = category;
            this.logger.log(`Action: Categorized lead ${context.lead.id} as ${category} based on score ${score}`);

            this.eventEmitter.emit('lead.categorized', {
                leadId: context.lead.id,
                category
            });
        } catch (error) {
            this.logger.error(`Error in executeCategorizeLeadAction: ${error.message}`);
            throw error;
        }
    }

    private async executeLeadFollowUpAction(config: any, context: any): Promise<void> {
        try {
            // Priority: context.configuration (subscriber defined) > node config (admin defined)
            const daysDelay = context.configuration?.leadFollowUpDelay ?? config.daysDelay ?? 1;
            const channel = context.configuration?.leadFollowUpChannel ?? config.channel ?? FollowUpChannel.CALL;
            const notes = context.configuration?.leadFollowUpNotes ?? config.notes ?? 'Automated follow-up';
            const priority = context.configuration?.leadFollowUpPriority ?? config.priority ?? FollowUpPriority.MEDIUM;
            
            const scheduledDate = new Date();
            scheduledDate.setDate(scheduledDate.getDate() + Number(daysDelay));

            // Create follow up task
            await this.leadFollowUpModel.create({
                leadId: context.lead.id,
                assignedTo: context.lead.assignedTo || context.userId, // Assign to lead owner or project owner
                channel: channel,
                scheduledDate: scheduledDate,
                notes: notes || 'Automated follow-up',
                priority: priority,
                status: FollowUpStatus.SCHEDULED,
                createdBy: context.userId
            });

            // Update next follow up on lead
            await this.leadModel.update(
                { nextFollowUpAt: scheduledDate },
                { where: { id: context.lead.id } }
            );

            context.lead.nextFollowUpAt = scheduledDate;
            this.logger.log(`Action: Scheduled follow-up for lead ${context.lead.id} on ${scheduledDate}`);

             this.eventEmitter.emit('lead.followUpScheduled', {
                leadId: context.lead.id,
                scheduledDate
            });

        } catch (error) {
            this.logger.error(`Error in executeLeadFollowUpAction: ${error.message}`);
            throw error;
        }
    }

    private async executeIntegrationNode(node: any, nodes: any[], edges: any[], context: any): Promise<void> {
        // reuse generic integration logic (External API, etc.) if needed or implement simplified
        // For now, implementing External API as it is common
        const { integrationType, ...config } = node.data || {};
         if (integrationType === 'external_api') {
            await this.executeExternalAPIIntegration(config, context);
        }
    }

    private async executeExternalAPIIntegration(config: any, context: any): Promise<void> {
        const { apiUrl, method = 'POST', headers = {}, bodyTemplate } = config;
        if (!apiUrl) return;

        try {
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
        } catch (error) {
            this.logger.error(`Integration failed: ${error.message}`);
        }
    }

    // ============= Helper Methods =============
    private interpolateTemplate(template: string, context: any): string {
        if (!template) return '';
        let result = template;
        const matches = template.match(/\{\{[\w.]+\}\}/g) || [];
        for (const match of matches) {
            const path = match.slice(2, -2);
            const value = this.getNestedValue(context, path);
            if (value !== undefined) {
                result = result.replace(match, String(value));
            }
        }
        return result;
    }

    private getNestedValue(obj: any, path: string): any {
        if (obj && typeof obj === 'object' && path in obj) return obj[path];
        const parts = path.split('.');
        let result = obj;
        for (const part of parts) {
            if (result && typeof result === 'object') result = result[part];
            else return undefined;
        }
        return result;
    }
}