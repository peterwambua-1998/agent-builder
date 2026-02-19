import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { SmsConfig } from '../models/sms-config.model';
import { SmsSession } from '../models/sms-session.model';
import { WorkflowEngineService } from '../services/workflow-engine.service';
import { SmsTriggerConfigDto, IncomingSmsDto } from './sms-trigger.dto';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const AfricasTalking = require('africastalking');

@Injectable()
export class SmsTriggerService {
    private readonly logger = new Logger(SmsTriggerService.name);
    private readonly SESSION_EXPIRY_MINUTES = 30;

    constructor(
        @InjectModel(SmsConfig) private smsConfigModel: typeof SmsConfig,
        @InjectModel(SmsSession) private smsSessionModel: typeof SmsSession,
        private readonly workflowEngineService: WorkflowEngineService
    ) {}

    async createOrUpdateConfig(
        agentId: string,
        configDto: SmsTriggerConfigDto
    ): Promise<SmsConfig> {
        const config = await this.smsConfigModel.findOne({
            where: { agentId }
        });
        if (config) {
            return await config.update(configDto);
        }
        return await this.smsConfigModel.create({ ...configDto, agentId });
    }

    async getConfig(agentId: string): Promise<SmsConfig> {
        const config = await this.smsConfigModel.findOne({
            where: { agentId }
        });
        if (!config) {
            throw new NotFoundException(
                `SMS configuration not found for agent ${agentId}`
            );
        }
        return config;
    }

    async handleIncomingSms(smsDto: IncomingSmsDto) {
        this.logger.log(
            `Received SMS from ${smsDto.from} to ${smsDto.to}: ${smsDto.text}`
        );

        // Find agent by phone number (to)
        let config = await this.smsConfigModel.findOne({
            where: { phoneNumber: smsDto.to },
            include: ['agent']
        });

        if (!config) {
            // Try searching by shortCode if defined
            config = await this.smsConfigModel.findOne({
                where: { shortCode: smsDto.to },
                include: ['agent']
            });

            if (!config) {
                this.logger.warn(
                    `No agent found for incoming number: ${smsDto.to}`
                );
                return {
                    status: 'ignored',
                    reason: 'No agent configured for this number'
                };
            }
        }

        return this.processSmsForAgent(config, smsDto);
    }

    private async processSmsForAgent(
        config: SmsConfig,
        smsDto: IncomingSmsDto
    ) {
        const agentId = config.agentId;
        const projectId = config.agent.projectId;
        const userPhone = smsDto.from;

        // Get or create session
        let session = await this.smsSessionModel.findOne({
            where: { phoneNumber: userPhone, agentId }
        });

        if (session) {
            // Check expiry
            if (new Date() > session.expiresAt) {
                session.status = 'abandoned';
                await session.save();
                session = null;
            }
        }

        if (!session) {
            session = await this.smsSessionModel.create({
                phoneNumber: userPhone,
                agentId,
                variables: {},
                messages: [],
                status: 'active',
                expiresAt: new Date(
                    Date.now() + this.SESSION_EXPIRY_MINUTES * 60 * 1000
                )
            });
        } else {
            // Extend expiry
            session.expiresAt = new Date(
                Date.now() + this.SESSION_EXPIRY_MINUTES * 60 * 1000
            );
            await session.save();
        }

        // Add user message to history
        await this.addMessageToSession(session, 'user', smsDto.text);

        // Get system state
        const systemState = session.variables._system || {
            currentNodeId: null,
            componentIndex: 0,
            status: 'idle',
            waitingFor: null
        };

        // Handle button logic mapping (Text -> Button ID)
        let inputData = smsDto.text;
        if (
            systemState.status === 'waiting_for_input' &&
            systemState.waitingFor === 'button' &&
            systemState.waitingData?.component?.content?.buttons
        ) {
            const buttons = systemState.waitingData.component.content.buttons;
            const match = buttons.find(
                (btn: any) =>
                    btn.label?.toLowerCase() === smsDto.text.toLowerCase()
            );
            if (match) {
                inputData = match.id;
            }
        }

        try {
            const result = await this.workflowEngineService.executeWorkflow(
                agentId,
                projectId,
                session.id,
                session.variables,
                systemState,
                inputData,
                userPhone
            );

            // Process bot messages
            const botMessages = result.messages.filter((m) => m.role === 'bot');
            const compatibleTypes = [
                'text',
                'audio',
                'link',
                'buttons',
                'textInput',
                'emailInput',
                'phoneInput',
                'dateInput',
                'datetimeInput',
                'dateRangeInput',
                'ai'
            ];

            for (const msg of botMessages) {
                if (!compatibleTypes.includes(msg.type)) {
                    continue;
                }

                let textToSend = '';
                if (msg.type === 'text') {
                    textToSend =
                        typeof msg.content === 'string'
                            ? msg.content
                            : msg.content.text;
                } else if (msg.type === 'ai') {
                    textToSend =
                        typeof msg.content === 'string'
                            ? msg.content
                            : msg.content.response || msg.content.text;
                } else if (msg.type === 'buttons') {
                    // For SMS, we list options as text
                    const buttons = msg.content.buttons
                        .map((b: any) => b.label)
                        .join('\n');
                    textToSend = `${msg.content.text || 'Choose an option:'}\n${buttons}`;
                } else if (msg.type === 'link') {
                    textToSend = `${msg.content.displayText || 'Link'}: ${msg.content.url}`;
                } else if (msg.type === 'audio') {
                    textToSend = `Audio: ${msg.content.src || msg.content.url}`;
                } else if (
                    [
                        'textInput',
                        'emailInput',
                        'phoneInput',
                        'dateInput',
                        'datetimeInput',
                        'dateRangeInput'
                    ].includes(msg.type)
                ) {
                    textToSend =
                        msg.content.title ||
                        msg.content.description ||
                        msg.content.placeholder ||
                        'Please enter value:';
                }

                if (textToSend) {
                    await this.sendSms(config, userPhone, textToSend);
                    await this.addMessageToSession(session, 'bot', textToSend);
                }
            }

            // Update session variables
            const updatedVariables = {
                ...result.variables,
                _system: result.systemState
            };

            session.variables = updatedVariables;
            session.updatedAt = new Date();
            await session.save();

            return { status: 'success' };
        } catch (error) {
            this.logger.error(
                `Workflow execution failed: ${error.message}`,
                error.stack
            );
            return { status: 'error', message: error.message };
        }
    }

    private async sendSms(config: SmsConfig, to: string, message: string) {
        try {
            const at = AfricasTalking({
                apiKey: config.apiKey,
                username: config.username
            });
            const sms = at.SMS;

            await sms.send({
                to: [to],
                message: message,
                from: config.shortCode || undefined
            });
            this.logger.log(`SMS sent to ${to}`);
        } catch (error) {
            this.logger.error(`Failed to send SMS: ${error.message}`);
        }
    }

    private async addMessageToSession(
        session: SmsSession,
        role: 'user' | 'bot',
        content: string
    ) {
        const messages = session.messages || [];
        messages.push({
            role,
            content,
            timestamp: new Date()
        });
        session.messages = messages;
        // We rely on session.save() being called later
    }
}
