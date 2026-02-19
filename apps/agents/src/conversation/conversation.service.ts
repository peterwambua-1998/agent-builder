import {
    Injectable,
    NotFoundException,
    InternalServerErrorException,
    Logger,
    Inject
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { WorkflowExecution } from '../models/workflow-execution.model';
import { ConversationMessage } from '../models/conversation-message.model';
import { VariableSnapshot } from '../models/variable-snapshot.model';
import { Variable } from '../models/variable.model';
import {
    SaveMessageDto,
    SaveVariableSnapshotDto,
    MessageResponseDto,
    VariableSnapshotResponseDto,
    ConversationDetailsDto
} from '../dto/conversation.dto';
import { WebSession } from '../models/web-session.model';
import { Workflow } from '../models/workflow.model';

@Injectable()
export class ConversationService {
    private readonly logger = new Logger(ConversationService.name);

    constructor(
        @InjectModel(WorkflowExecution)
        private workflowExecutionModel: typeof WorkflowExecution,
        @InjectModel(ConversationMessage)
        private conversationMessageModel: typeof ConversationMessage,
        @InjectModel(VariableSnapshot)
        private variableSnapshotModel: typeof VariableSnapshot,
        @InjectModel(Variable)
        private variableModel: typeof Variable,
        @InjectModel(WebSession) private webSessionModel: typeof WebSession,
        @InjectModel(Workflow) private workflowModel: typeof Workflow,
        @Inject('CRM_SERVICE') private readonly crmClient: ClientProxy,
        @Inject('TICKET_SERVICE') private readonly ticketClient: ClientProxy
    ) { }

    // Save a conversation message
    async saveMessage(dto: SaveMessageDto): Promise<MessageResponseDto> {
        try {
            // Verify execution exists
            const execution = await this.workflowExecutionModel.findByPk(
                dto.executionId
            );
            if (!execution) {
                throw new NotFoundException(
                    `Execution with ID ${dto.executionId} not found`
                );
            }

            // Get the next sequence number
            const lastMessage = await this.conversationMessageModel.findOne({
                where: { executionId: dto.executionId },
                order: [['sequenceNumber', 'DESC']]
            });

            const sequenceNumber = lastMessage
                ? lastMessage.sequenceNumber + 1
                : 1;

            const message = await this.conversationMessageModel.create({
                executionId: dto.executionId,
                sequenceNumber,
                role: dto.role,
                content: dto.content,
                componentType: dto.componentType,
                nodeId: dto.nodeId,
                nodeType: dto.nodeType,
                metadata: dto.metadata || {},
                timestamp: new Date()
            } as any);

            this.logger.debug(
                `Saved message ${message.id} for execution ${dto.executionId}`
            );
            return this.mapMessageToDto(message);
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            this.logger.error(
                `Error saving message: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException('Failed to save message');
        }
    }

    // Get messages by execution
    async getMessagesByExecution(
        executionId: string
    ): Promise<MessageResponseDto[]> {
        try {
            const messages = await this.conversationMessageModel.findAll({
                where: { executionId },
                order: [['sequenceNumber', 'ASC']]
            });

            return messages.map((msg) => this.mapMessageToDto(msg));
        } catch (error) {
            this.logger.error(
                `Error fetching messages: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException('Failed to fetch messages');
        }
    }

    // Save variable snapshot
    async saveVariableSnapshot(
        dto: SaveVariableSnapshotDto
    ): Promise<VariableSnapshotResponseDto> {
        try {
            // Verify execution exists
            const execution = await this.workflowExecutionModel.findByPk(
                dto.executionId
            );
            if (!execution) {
                throw new NotFoundException(
                    `Execution with ID ${dto.executionId} not found`
                );
            }


            const snapshot = await this.variableSnapshotModel.create({
                executionId: dto.executionId,
                messageId: dto.messageId,
                variableId: dto.variableId,
                variableName: dto.variableName,
                value: dto.value,
                capturedAt: new Date(),
                captureReason: dto.captureReason
            } as any);

            console.log('Saving variable snapshot:', JSON.stringify(dto, null, 2));


            // this.logger.debug(
            //     `Saved variable snapshot ${snapshot.id} for execution ${dto.executionId}`
            // );

            // Trigger lead creation/update if it's a system variable
            try {
                await this.checkAndCreateLead(execution);
            } catch (leadError) {
                this.logger.error(`Error checking/creating lead: ${leadError.message}`);
            }

            // Check and create ticket if all required variables are present
            try {
                await this.checkAndCreateTicket(execution);
            } catch (ticketError) {
                this.logger.error(`Error checking/creating ticket: ${ticketError.message}`);
            }

            return this.mapSnapshotToDto(snapshot.toJSON());
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            this.logger.error(
                `Error saving variable snapshot: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to save variable snapshot'
            );
        }
    }

    private async checkAndCreateLead(execution: WorkflowExecution) {
        console.log('check create lead')
        // Check if lead already created
        if (execution.metadata && (execution.metadata as any).leadCreated) {
            return;
        }

        // Get all snapshots for this execution
        const snapshots = await this.variableSnapshotModel.findAll({
            where: { executionId: execution.id }
        });

        console.log('snapshots', JSON.stringify(snapshots, null, 2));
        
        const variables: Record<string, any> = {};
        snapshots.forEach(s => {
            variables[s.variableName] = s.value;
        });
        

        // Map variable names to required fields
        const hasName = variables['full_name'];
        const hasEmail = variables['email'];
        const hasPhone = variables['phone_number'];
        const hasCartVariable = variables['cart_variable'];
        // constract products array if cart variable exists

        console.log('has name', hasName);
        console.log('has email', hasEmail);
        console.log('has cart', hasCartVariable);
        let products: any = [];
        if (hasCartVariable && hasCartVariable.items) {

            const items = hasCartVariable.items;
            const productMap: Record<string, Set<string>> = {};
            items.forEach((item: any) => {
                if (!productMap[item.productId]) {
                    productMap[item.productId] = new Set<string>();
                }
                productMap[item.productId].add(item.variantId);
            });
            products = Object.entries(productMap).map(([productId, variantSet]) => ({
                productId,
                variants: Array.from(variantSet)
            }));
        };

        console.log('products', (hasName != undefined && hasEmail != undefined && hasPhone != undefined));

        if (hasName != undefined && hasEmail != undefined && hasPhone != undefined) {
            this.logger.log(`At least one lead variable collected for execution ${execution.id}. Creating/updating lead...`);

            const leadDto = {
                name: hasName,
                email: hasEmail,
                phone_number: hasPhone,
                project_id: execution.projectId,
                source: 'agent',
                agentSessionId: execution.sessionId,
                userId: execution.userId,
                products: products
            };

            // Send to CRM service
            this.crmClient.emit('crm.leads.create_or_update', leadDto);

            // Update metadata
            const metadata = { ...(execution.metadata || {}), leadCreated: true };
            await execution.update({ metadata });

            this.logger.log(`Lead creation/update triggered for execution ${execution.id}`);
        }
    }

    private async checkAndCreateTicket(execution: WorkflowExecution) {
        // Check if ticket already created
        if (execution.metadata && (execution.metadata as any).ticketCreated) {
            return;
        }

        // Get all snapshots for this execution
        const snapshots = await this.variableSnapshotModel.findAll({
            where: { executionId: execution.id }
        });

        const variables: Record<string, any> = {};
        snapshots.forEach(s => {
            variables[s.variableName] = s.value;
        });

        // Map variable names to required fields
        // Assuming variable names are: full_name, email, phone, ticket_subject, ticket_description
        // Note: phone_number vs phone. The prompt says "phone". Previous lead logic used "phone_number".
        // I will check for "phone" as per prompt, but also maybe "phone_number" for robustness if they are same.
        // Prompt explicitly says: "full_name, email, phone, ticket_subject and ticket_description"

        const hasFullName = variables['ticket_full_name'];
        const hasEmail = variables['ticket_email'];
        const hasPhone = variables['ticket_phone'] || variables['ticket_phone_number']; // Fallback to phone_number
        const hasSubject = variables['ticket_subject'];
        const hasDescription = variables['ticket_description'];

        if (hasFullName && hasEmail && hasPhone && hasSubject && hasDescription) {
            this.logger.log(`All required ticket variables collected for execution ${execution.id}. Creating ticket...`);

            const ticketDto = {
                subject: hasSubject,
                description: hasDescription,
                requester_name: hasFullName,
                requester_email: hasEmail,
                requester_phone: hasPhone,
                project_id: execution.projectId,
                source: 'agent',
            };

            // Send to ticket service
            this.ticketClient.emit('tickets-service.tickets.create', ticketDto);

            // Update metadata
            const metadata = { ...(execution.metadata || {}), ticketCreated: true };
            await execution.update({ metadata });

            this.logger.log(`Ticket creation triggered for execution ${execution.id}`);
        }
    }

    // Get variable snapshots by execution
    async getVariableSnapshots(
        executionId: string
    ): Promise<VariableSnapshotResponseDto[]> {
        try {
            const snapshots = await this.variableSnapshotModel.findAll({
                where: { executionId },
                include: [
                    {
                        model: Variable,
                        as: 'variable', // Make sure this matches the alias in your VariableSnapshot model
                        attributes: ['type'] // Only load the fields you need
                    }
                ],
                order: [['capturedAt', 'ASC']]
            });

            return snapshots.map((snapshot) =>
                this.mapSnapshotToDto(snapshot.toJSON())
            );
        } catch (error) {
            this.logger.error(
                `Error fetching variable snapshots: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to fetch variable snapshots'
            );
        }
    }

    // Get variable timeline (history for specific variable)
    async getVariableTimeline(
        executionId: string,
        variableName: string
    ): Promise<VariableSnapshotResponseDto[]> {
        try {
            const snapshots = await this.variableSnapshotModel.findAll({
                where: { executionId, variableName },
                order: [['capturedAt', 'ASC']]
            });

            return snapshots.map((snapshot) => this.mapSnapshotToDto(snapshot));
        } catch (error) {
            this.logger.error(
                `Error fetching variable timeline: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to fetch variable timeline'
            );
        }
    }

    // Get complete conversation details
    async getConversationDetails(
        executionId: string
    ): Promise<ConversationDetailsDto> {
        try {
            const execution =
                await this.workflowExecutionModel.findByPk(executionId);
            if (!execution) {
                throw new NotFoundException(
                    `Execution with ID ${executionId} not found`
                );
            }

            const [messages, variableSnapshots] = await Promise.all([
                this.getMessagesByExecution(executionId),
                this.getVariableSnapshots(executionId)
            ]);

            // Calculate stats
            const totalMessages = messages.length;
            const nodesExecuted = execution.executionPath
                ? execution.executionPath.length
                : 0;
            let duration: number | undefined;

            if (execution.completedAt && execution.startedAt) {
                duration = Math.round(
                    (new Date(execution.completedAt).getTime() -
                        new Date(execution.startedAt).getTime()) /
                    1000
                );
            }

            return {
                execution: {
                    id: execution.id,
                    agentId: execution.agentId,
                    workflowId: execution.workflowId,
                    sessionId: execution.sessionId,
                    userId: execution.userId,
                    projectId: execution.projectId,
                    status: execution.status,
                    startedAt: execution.startedAt,
                    completedAt: execution.completedAt,
                    executionPath: execution.executionPath,
                    metadata: execution.metadata,
                    errorMessage: execution.errorMessage
                },
                messages,
                variableSnapshots,
                stats: {
                    totalMessages,
                    duration,
                    nodesExecuted
                }
            };
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            this.logger.error(
                `Error fetching conversation details: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to fetch conversation details'
            );
        }
    }

    // Export conversation
    async exportConversation(
        executionId: string,
        format: 'json' | 'csv'
    ): Promise<string> {
        try {
            const details = await this.getConversationDetails(executionId);

            if (format === 'json') {
                return JSON.stringify(details, null, 2);
            } else {
                // CSV export
                let csv =
                    'Sequence,Role,ComponentType,NodeId,Content,Timestamp\n';
                details.messages.forEach((msg) => {
                    const content =
                        typeof msg.content === 'object'
                            ? JSON.stringify(msg.content).replace(/"/g, '""')
                            : msg.content;
                    csv += `${msg.sequenceNumber},"${msg.role}","${msg.componentType}","${msg.nodeId || ''}","${content}","${msg.timestamp}"\n`;
                });
                return csv;
            }
        } catch (error) {
            this.logger.error(
                `Error exporting conversation: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to export conversation'
            );
        }
    }

    // Delete conversation
    async deleteConversation(executionId: string): Promise<void> {
        try {
            const execution =
                await this.workflowExecutionModel.findByPk(executionId);
            if (!execution) {
                throw new NotFoundException(
                    `Execution with ID ${executionId} not found`
                );
            }

            // Cascade delete will handle messages and snapshots
            await execution.destroy();

            this.logger.log(`Deleted conversation ${executionId}`);
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            this.logger.error(
                `Error deleting conversation: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to delete conversation'
            );
        }
    }

    // Helper methods to map models to DTOs
    private mapMessageToDto(message: ConversationMessage): MessageResponseDto {
        return {
            id: message.id,
            executionId: message.executionId,
            sequenceNumber: message.sequenceNumber,
            role: message.role,
            content: message.content,
            componentType: message.componentType,
            nodeId: message.nodeId,
            nodeType: message.nodeType,
            metadata: message.metadata,
            timestamp: message.timestamp
        };
    }

    private mapSnapshotToDto(snapshot: any): VariableSnapshotResponseDto {
        console.log(snapshot.variable);

        return {
            id: snapshot.id,
            executionId: snapshot.executionId,
            messageId: snapshot.messageId,
            variableId: snapshot.variableId,
            variableName: snapshot.variableName,
            value: snapshot.value,
            capturedAt: snapshot.capturedAt,
            captureReason: snapshot.captureReason,
            variableType: (snapshot as any).variable?.type || 'user' // Include variable type from joined relation
        };
    }
}
