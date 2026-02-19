import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Inject,
    UseGuards,
    UseInterceptors,
    UploadedFile,
    Query,
    BadRequestException,
    Patch
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CreateAgentDto, UpdateAgentDto } from '@app/common/dto/agents.dto';
import {
    CreateVariableDto,
    UpdateVariableDto
} from '@app/common/dto/variable.dto';
import {
    CreateAIGlobalSettingsDto,
    UpdateAIGlobalSettingsDto
} from '@app/common/dto/ai-global-settings.dto';
import {
    CreateAiInstructionsDto,
    UpdateAiInstructionsDto
} from '@app/common/dto/ai-instructions.dto';
import { CreateIntentDto, UpdateIntentDto } from '@app/common/dto/intent.dto';
import { UserId } from './decorators/user.decorator';

@Controller('agents')
@UseGuards(JwtAuthGuard)
export class AgentsGatewayController {
    constructor(@Inject('AGENTS_SERVICE') private agentsClient: ClientProxy) {}

    @Get(':projectId')
    async findAll(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.agentsClient.send('agents.findAll', { userId, projectId })
        );
    }

    @Get('/one/:id')
    async findOne(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('agents.findOne', { id })
        );
    }

    @Post()
    async create(@Body() createAgentDto: any, @UserId() userId: string) {
        const agentData = {
            ...createAgentDto,
            userId
        };
        return await firstValueFrom(
            this.agentsClient.send('agents.create', agentData)
        );
    }

    @Put(':id')
    async update(@Param('id') id: string, @Body() updateAgentDto: any) {
        return await firstValueFrom(
            this.agentsClient.send('agents.update', { id, updateAgentDto })
        );
    }

    @Delete(':id')
    async remove(@Param('id') id: string) {
        let res = await firstValueFrom(
            this.agentsClient.send('agents.remove', { id })
        );
        return res;
    }

    @Get('config/:id')
    async getConfig(@Param('id') id: string) {
        let res = await firstValueFrom(
            this.agentsClient.send('agents.config', { id })
        );
        return res;
    }

    @Put('message-delay/:agentId')
    async updateMessageDelay(
        @Param('agentId') agentId: string,
        @Body() body: { messageDelaySeconds: number }
    ) {
        return await firstValueFrom(
            this.agentsClient.send('agents.updateMessageDelay', {
                agentId,
                messageDelaySeconds: body.messageDelaySeconds
            })
        );
    }

    // Variable routes
    @Get('variables/:agentId')
    async findAllVariables(@Param('agentId') agentId: string) {
        return await firstValueFrom(
            this.agentsClient.send('variables.findAll', { agentId })
        );
    }

    @Get('variable/:id')
    async findOneVariable(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('variables.findOne', { id })
        );
    }

    @Post('variables')
    async createVariable(@Body() createVariableDto: any) {
        return await firstValueFrom(
            this.agentsClient.send('variables.create', createVariableDto)
        );
    }

    @Put('variables/:id')
    async updateVariable(
        @Param('id') id: string,
        @Body() updateVariableDto: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('variables.update', {
                id,
                updateVariableDto
            })
        );
    }

    @Delete('variables/:id')
    async removeVariable(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('variables.remove', { id })
        );
    }

    // AI Global Settings routes
    @Get('ai-global-settings/:agentId')
    async findAIGlobalSettingsByAgentId(@Param('agentId') agentId: string) {
        let r = await firstValueFrom(
            this.agentsClient.send('ai-global-settings.findByAgentId', {
                agentId
            })
        );
        return r;
    }

    @Get('ai-global-settings/setting/:id')
    async findOneAIGlobalSetting(@Param('id') id: string) {
        return firstValueFrom(
            this.agentsClient.send('ai-global-settings.findOne', { id })
        );
    }

    @Post('ai-global-settings')
    async createAIGlobalSettings(
        @Body() createAIGlobalSettingsDto: CreateAIGlobalSettingsDto
    ) {
        return await firstValueFrom(
            this.agentsClient.send(
                'ai-global-settings.create',
                createAIGlobalSettingsDto
            )
        );
    }

    @Put('ai-global-settings/:id')
    async updateAIGlobalSettings(
        @Param('id') id: string,
        @Body() updateAIGlobalSettingsDto: UpdateAIGlobalSettingsDto
    ) {
        return await firstValueFrom(
            this.agentsClient.send('ai-global-settings.update', {
                id,
                updateAIGlobalSettingsDto
            })
        );
    }

    @Put('ai-global-settings/agent/:agentId')
    async updateAIGlobalSettingsByAgentId(
        @Param('agentId') agentId: string,
        @Body() updateAIGlobalSettingsDto: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('ai-global-settings.updateByAgentId', {
                agentId,
                updateAIGlobalSettingsDto
            })
        );
    }

    @Delete('ai-global-settings/:id')
    async removeAIGlobalSettings(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('ai-global-settings.remove', { id })
        );
    }

    // AI Instructions routes
    @Get('ai-instructions/:agentId')
    async findAllAIInstructions(@Param('agentId') agentId: string) {
        return await firstValueFrom(
            this.agentsClient.send('ai-instructions.findAll', { agentId })
        );
    }

    @Get('ai-instructions/instruction/:id')
    async findOneAIInstruction(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('ai-instructions.findOne', { id })
        );
    }

    @Post('ai-instructions')
    async createAIInstruction(
        @Body() createAiInstructionsDto: CreateAiInstructionsDto
    ) {
        return await firstValueFrom(
            this.agentsClient.send(
                'ai-instructions.create',
                createAiInstructionsDto
            )
        );
    }

    @Put('ai-instructions/:id')
    async updateAIInstruction(
        @Param('id') id: string,
        @Body() updateAiInstructionsDto: UpdateAiInstructionsDto
    ) {
        return await firstValueFrom(
            this.agentsClient.send('ai-instructions.update', {
                id,
                updateAiInstructionsDto
            })
        );
    }

    @Delete('ai-instructions/:id')
    async removeAIInstruction(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('ai-instructions.remove', { id })
        );
    }

    // Intent routes
    @Get('intents/:agentId')
    async findAllIntents(@Param('agentId') agentId: string) {
        return await firstValueFrom(
            this.agentsClient.send('intents.findAll', { agentId })
        );
    }

    @Get('intent/:id')
    async findOneIntent(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('intents.findOne', { id })
        );
    }

    @Post('intents')
    async createIntent(@Body() createIntentDto: CreateIntentDto) {
        return await firstValueFrom(
            this.agentsClient.send('intents.create', createIntentDto)
        );
    }

    @Put('intents/:id')
    async updateIntent(
        @Param('id') id: string,
        @Body() updateIntentDto: UpdateIntentDto
    ) {
        return await firstValueFrom(
            this.agentsClient.send('intents.update', { id, updateIntentDto })
        );
    }

    @Delete('intents/:id')
    async removeIntent(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('intents.remove', { id })
        );
    }
    // Flow routes
    @Post('flow/save')
    async saveFlow(@Body() saveFlowDto: any) {
        return await firstValueFrom(
            this.agentsClient.send('save_flow', saveFlowDto)
        );
    }

    @Post('flow/node-file')
    @UseInterceptors(
        FileInterceptor('file', {
            storage: diskStorage({
                destination: './uploads/nodes',
                filename: (_, file, cb) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
                    cb(null, filename);
                }
            })
        })
    )
    async saveNodeFile(@UploadedFile() file: Express.Multer.File) {
        return await firstValueFrom(
            this.agentsClient.send('save_node_file', file)
        );
    }

    @Get('flow/:agentId')
    async getFlow(@Param('agentId') agentId: string) {
        return await firstValueFrom(
            this.agentsClient.send('get_flow', { agentId })
        );
    }

    @Post('flow/ai-config')
    async saveAIConfig(@Body() saveAIConfigDto: any) {
        return await firstValueFrom(
            this.agentsClient.send('save_ai_config', saveAIConfigDto)
        );
    }

    @Get('flow/current/:agentId/:convoId')
    async getCurrentNodeAndIndex(
        @Param('agentId') agentId: string,
        @Param('convoId') convoId: string
    ) {
        return await firstValueFrom(
            this.agentsClient.send('get_current_node_and_index', {
                agentId,
                convoId
            })
        );
    }

    @Post('flow/current')
    async saveCurrentNodeAndIndex(@Body() dto: any) {
        return await firstValueFrom(
            this.agentsClient.send('save_current_node_and_index', dto)
        );
    }

    @Delete('flow/current')
    async deleteCurrentNodeIndex(@Body() dto: any) {
        return await firstValueFrom(
            this.agentsClient.send('delete_current_node_index', dto)
        );
    }

    @Post('flow/enhance-text')
    async enhanceBotText(@Body() dto: any, @UserId() userId: string) {
        return await firstValueFrom(
            this.agentsClient.send('enhance_bot_text', { ...dto, userId })
        );
    }

    @Post('flow/message-delay')
    async saveBotMessageDelay(@Body() dto: any) {
        return await firstValueFrom(
            this.agentsClient.send('save_bot_message_delay', dto)
        );
    }

    @Post('flow/audio')
    @UseInterceptors(
        FileInterceptor('audio', {
            storage: diskStorage({
                destination: './uploads/audio',
                filename: (_, file, cb) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
                    cb(null, filename);
                }
            }),
            fileFilter: (_, file, cb) => {
                if (
                    file.mimetype === 'audio/mpeg' ||
                    file.mimetype === 'audio/wav'
                ) {
                    cb(null, true);
                } else {
                    cb(
                        new Error('Only MP3 and WAV audio files are allowed'),
                        false
                    );
                }
            },
            limits: {
                fileSize: 50 * 1024 * 1024 // 50MB limit
            }
        })
    )
    async saveAudioFlow(@UploadedFile() file: Express.Multer.File) {
        return await firstValueFrom(
            this.agentsClient.send('save_audio_flow', file)
        );
    }

    @Post('flow/image')
    @UseInterceptors(
        FileInterceptor('image', {
            storage: diskStorage({
                destination: './uploads/images',
                filename: (_, file, cb) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
                    cb(null, filename);
                }
            }),
            fileFilter: (_, file, cb) => {
                const allowedTypes = [
                    'image/jpeg',
                    'image/png',
                    'image/gif',
                    'image/jpg'
                ];
                if (allowedTypes.includes(file.mimetype)) {
                    cb(null, true);
                } else {
                    cb(
                        new Error(
                            'Only JPEG, PNG, GIF, and JPG image files are allowed'
                        ),
                        false
                    );
                }
            },
            limits: {
                fileSize: 50 * 1024 * 1024 // 50MB limit
            }
        })
    )
    async saveImageFlow(@UploadedFile() file: Express.Multer.File) {
        return await firstValueFrom(
            this.agentsClient.send('save_image_flow', file)
        );
    }

    @Post('flow/video')
    @UseInterceptors(
        FileInterceptor('video', {
            storage: diskStorage({
                destination: './uploads/videos',
                filename: (_, file, cb) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
                    cb(null, filename);
                }
            }),
            fileFilter: (_, file, cb) => {
                if (file.mimetype === 'video/mp4') {
                    cb(null, true);
                } else {
                    cb(new Error('Only MP4 video files are allowed'), false);
                }
            },
            limits: {
                fileSize: 50 * 1024 * 1024 // 50MB limit
            }
        })
    )
    async saveVideoFlow(@UploadedFile() file: Express.Multer.File) {
        return await firstValueFrom(
            this.agentsClient.send('save_video_flow', file)
        );
    }

    // Workflow routes
    @Post('workflows')
    async createWorkflow(@Body() createWorkflowDto: any) {
        return await firstValueFrom(
            this.agentsClient.send('create_workflow', createWorkflowDto)
        );
    }

    @Get('workflows/:agentId')
    async getWorkflowsByAgent(@Param('agentId') agentId: string) {
        return await firstValueFrom(
            this.agentsClient.send('get_workflows_by_agent', { agentId })
        );
    }

    @Get('workflow/:id')
    async getWorkflowById(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('get_workflow_by_id', { id })
        );
    }

    @Put('workflow/:id')
    async updateWorkflow(
        @Param('id') id: string,
        @Body() updateWorkflowDto: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('update_workflow', { id, updateWorkflowDto })
        );
    }

    @Delete('workflow/:id')
    async deleteWorkflow(@Param('id') id: string) {
        return await firstValueFrom(
            this.agentsClient.send('delete_workflow', { id })
        );
    }

    @Post('/mail-qr-code')
    async mailQrCode(
        @Body()
        data: {
            to: string;
            subject: string;
            body: string;
            qrCodeImage?: string;
        }
    ) {
        return await firstValueFrom(
            this.agentsClient.send('agents.mailQrCode', data)
        );
    }

    @Post('workflow/save/:agentId')
    async saveWorkflowData(
        @Param('agentId') agentId: string,
        @Body() workflowData: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('save_workflow_data', {
                agentId,
                workflowData
            })
        );
    }

    @Get('workflow/data/:agentId')
    async getWorkflowData(@Param('agentId') agentId: string) {
        return await firstValueFrom(
            this.agentsClient.send('get_workflow_data', { agentId })
        );
    }

    @Get('agent-configs/:agentId')
    async getAgentConfig(
        @Param('agentId') agentId: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        // Ensure projectId is present if it's required by the microservice for context/auth
        if (!projectId) {
            throw new BadRequestException('Project ID is required.');
        }

        try {
            return await firstValueFrom(
                this.agentsClient.send('agentConfig.get', {
                    agentId,
                    userId, // Pass userId for context/authorization in microservice
                    projectId // Pass projectId for context/authorization in microservice
                })
            );
        } catch (error) {
            console.error('Error in gateway getting agent config:', error);
            throw error;
        }
    }

    @Post('agent-configs')
    async createAgentConfig(
        @Body() createAgentConfigDto: any,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        console.log('dan');

        // Ensure projectId is present if it's required by the microservice for context/auth
        if (!projectId) {
            throw new BadRequestException('Project ID is required.');
        }
        // Ensure agentId is present in the DTO
        if (!createAgentConfigDto.agentId) {
            throw new BadRequestException(
                'Agent ID is required to create a config.'
            );
        }

        try {
            return await firstValueFrom(
                this.agentsClient.send('agentConfig.create', {
                    ...createAgentConfigDto,
                    userId, // Override or ensure userId from auth
                    projectId // Override or ensure projectId from query
                })
            );
        } catch (error) {
            console.error('Error in gateway creating agent config:', error);
            throw error;
        }
    }

    @Patch('agent-configs/:configId')
    async updateAgentConfig(
        @Param('configId') configId: string,
        @Body() updateAgentConfigDto: any,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        // Ensure projectId is present if it's required by the microservice for context/auth
        if (!projectId) {
            throw new BadRequestException('Project ID is required.');
        }

        try {
            return await firstValueFrom(
                this.agentsClient.send('agentConfig.update', {
                    configId,
                    dto: { ...updateAgentConfigDto, userId, projectId }
                })
            );
        } catch (error) {
            console.error('Error in gateway updating agent config:', error);
            throw error;
        }
    }

    @Post('agent-configs/:agentConfigId/avatar')
    @UseInterceptors(
        FileInterceptor('image', {
            storage: diskStorage({
                destination: './uploads/avatars',
                filename: (_, file, cb) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
                    cb(null, filename);
                }
            }),
            fileFilter: (_, file, cb) => {
                const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
                if (allowedTypes.includes(file.mimetype)) {
                    cb(null, true);
                } else {
                    cb(
                        new Error(
                            'Only JPEG, PNG, and JPG image files are allowed'
                        ),
                        false
                    );
                }
            },
            limits: {
                fileSize: 10 * 1024 * 1024 // 10MB limit
            }
        })
    )
    async updateAvatar(
        @Param('agentConfigId') agentConfigId: string,
        @UploadedFile() file: Express.Multer.File,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        // Validate required fields early
        if (!projectId) {
            throw new BadRequestException('Project ID is required.');
        }

        if (!file) {
            throw new BadRequestException('Image file is required.');
        }

        try {
            // Read file data from disk
            const fileBuffer = fs.readFileSync(file.path);
            const fileData = fileBuffer.toString('base64');

            // Clean up the uploaded file
            fs.unlinkSync(file.path);

            return await firstValueFrom(
                this.agentsClient.send('agentConfig.updateAvatar', {
                    agentConfigId,
                    fileData,
                    fileName: file.originalname,
                    userId, // Pass userId for context/authorization in microservice
                    projectId // Pass projectId for context/authorization in microservice
                })
            );
        } catch (error) {
            // Clean up file if it exists and there's an error
            if (file && file.path && fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
            console.error('Error in gateway updating avatar:', error);
            throw error;
        }
    }

    @Get('settings/:agentId')
    async getSettings(@Param('agentId') agentId: string) {
        return await firstValueFrom(
            this.agentsClient.send('get_settings', { agentId })
        );
    }

    @Put('settings/:agentId')
    async updateSettings(
        @Param('agentId') agentId: any,
        @Body() updateDto: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('update_settings', {
                agentId,
                updateDto
            })
        );
    }

    @Post('ask-model')
    async askModel(@Body() data: any, @UserId() userId: string) {
        try {
            // Ensure userId is included in the request
            const requestData = { ...data, userId };

            // Send the request to the agents service
            return await firstValueFrom(
                this.agentsClient.send('ask_model', requestData)
            );
        } catch (error) {
            console.error('Error in agents gateway askModel:', error);
            throw new BadRequestException(
                `Failed to process model query: ${error.message}`
            );
        }
    }

    // Conversation Endpoints
    @Post('conversations/start')
    async startConversation(@Body() data: any, @UserId() userId: string) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.start_execution', {
                ...data,
                userId
            })
        );
    }

    @Post('conversations/:executionId/complete')
    async completeConversation(
        @Param('executionId') executionId: string,
        @Body() data: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.complete_execution', {
                executionId,
                ...data
            })
        );
    }

    @Post('conversations/:executionId/track-node')
    async trackNodeExecution(
        @Param('executionId') executionId: string,
        @Body() data: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.track_node', {
                executionId,
                ...data
            })
        );
    }

    @Post('conversations/:executionId/messages')
    async saveConversationMessage(
        @Param('executionId') executionId: string,
        @Body() data: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.save_message', {
                executionId,
                ...data
            })
        );
    }

    @Post('conversations/:executionId/variables')
    async saveVariableSnapshot(
        @Param('executionId') executionId: string,
        @Body() data: any
    ) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.save_variable_snapshot', {
                executionId,
                ...data
            })
        );
    }

    @Get('conversations/agent/:agentId')
    async getConversationsByAgent(
        @Param('agentId') agentId: string,
        @Query() filters: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.get_by_agent', {
                agentId,
                userId,
                ...filters
            })
        );
    }

    @Get('conversations/:executionId')
    async getConversationDetails(@Param('executionId') executionId: string) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.get_by_execution', {
                executionId
            })
        );
    }

    @Get('conversations/agent/:agentId/stats')
    async getConversationStats(
        @Param('agentId') agentId: string,
        @Query('projectId') projectId: string
    ) {
        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }
        return await firstValueFrom(
            this.agentsClient.send('conversation.get_stats', {
                agentId,
                projectId
            })
        );
    }

    @Get('conversations/:executionId/export')
    async exportConversation(
        @Param('executionId') executionId: string,
        @Query('format') format: string = 'json'
    ) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.export', {
                executionId,
                format
            })
        );
    }

    @Delete('conversations/:executionId')
    async deleteConversation(@Param('executionId') executionId: string) {
        return await firstValueFrom(
            this.agentsClient.send('conversation.delete', { executionId })
        );
    }

    @Post('short-link')
    async createShortLink(@Body() data: { url: string }) {
        return await firstValueFrom(
            this.agentsClient.send('agents.createShortLink', data)
        );
    }

    @Post('/web-checkout')
    async triggerCheckout(
        @Body() data: { sessionId: string; projectId: string; agentId: string }
    ) {
        return await firstValueFrom(
            this.agentsClient.send('agents.triggerCheckout', data)
        );
    }

    // store sms  config
    @Post('/sms-config/create')
    async createSmsConfig(@Body() body: any, @UserId() userId: any) {
        return await firstValueFrom(
            this.agentsClient.send('smsTrigger.createConfig', {
                ...body,
                userId
            })
        );
    }
    @Post('/sms-config/get')
    async getSmsConfig(@Body() body: any) {
        return await firstValueFrom(
            this.agentsClient.send('smsTrigger.getConfig', {
                ...body
            })
        );
    }
}
