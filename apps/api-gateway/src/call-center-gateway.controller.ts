import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    BadRequestException,
    UseGuards,
    HttpCode,
    HttpStatus,
    Inject,
    ParseUUIDPipe
} from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { UserId } from './decorators/user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { getAllTemplates } from 'apps/ticket/src/call-center/config/ivr-templates';

@Controller('call-center')
@UseGuards(JwtAuthGuard)
export class CallCenterGatewayController {
    constructor(
        @Inject('TICKET_SERVICE') private readonly callCenterClient: ClientProxy
    ) {}

    private withAuth(data: any = {}, userId?: string, projectId?: string) {
        return { ...data, userId, projectId };
    }

    // ============ CALL ENDPOINTS ============

    @Post('calls')
    async createCall(
        @UserId() userId: string,
        @Body() createCallDto: any,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.create',
                this.withAuth({ createCallDto }, userId, projectId)
            )
        );
    }

    @Get('calls')
    async findAllCalls(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query() filters?: any
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.findAll',
                this.withAuth({ filters }, userId, projectId)
            )
        );
    }

    @Get('calls/:id')
    async findOneCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.findOne',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

      @Patch('calls/:id')
    async updateCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Body() updateCallDto: any
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.update',
                this.withAuth({ id, updateCallDto }, userId, projectId)
            )
        );
    }

    
    @Delete('calls/:id')
    async deleteCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.delete',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Post('calls/:id/start')
    async startCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.start',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Post('calls/:id/activate')
    @HttpCode(HttpStatus.OK)
    async activateCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId) {
            throw new BadRequestException(
                'User ID and Project ID are required'
            );
        }

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.activate',
                this.withAuth({ id }, userId, projectId)
            )
        );
}

    @Post('calls/:id/end')
    async endCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Body() body: { duration?: number }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.end',
                this.withAuth(
                    { id, duration: body.duration },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('calls/:id/mute')
    async muteCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Body() body: { mute: boolean }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.mute',
                this.withAuth({ id, mute: body.mute }, userId, projectId)
            )
        );
    }

    @Post('calls/:id/hold')
    @HttpCode(HttpStatus.OK)
    async holdCall(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Body() body: { hold: boolean }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.calls.hold',
                this.withAuth(
                    { id, hold: body.hold },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('calls/:id/dtmf')
async sendDTMF(
    @UserId() userId: string,
    @Param('id') id: string,
    @Query('projectId') projectId: string,
    @Body() body: { digits: string }
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send(
            'callcenter.calls.dtmf',
            this.withAuth({ callId: id, digits: body.digits }, userId, projectId)
        )
    );
}

// ============ RECORDING ENDPOINTS ============

    @Post('calls/:callId/recording/start')
    @HttpCode(HttpStatus.OK)
    async startRecording(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string,
        @Body() createRecordingDto?: any
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.recordings.start',
                this.withAuth(
                    { callId, createRecordingDto },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('calls/:callId/recording/stop')
    @HttpCode(HttpStatus.OK)
    async stopRecording(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.recordings.stop',
                this.withAuth({ callId }, userId, projectId)
            )
        );
    }

    @Get('recordings')
    async findAllRecordings(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('callId') callId?: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.recordings.findAll',
                this.withAuth({ callId }, userId, projectId)
            )
        );
    }

    @Get('recordings/:id')
    async findOneRecording(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.recordings.findOne',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Delete('recordings/:id')
    @HttpCode(HttpStatus.OK)
    async deleteRecording(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.recordings.delete',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }



        @Post('audio-messages/regenerate')
    async regenerateAudioMessages(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.audio.regenerate',
                this.withAuth({}, userId, projectId)
            )
        );
    }
    
     // ============ QUEUE ENDPOINTS ============

    @Post('queue/add')
    @HttpCode(HttpStatus.OK)
    async addToQueue(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body() addToQueueDto: {
            callId: string;
            phoneNumber: string;
            contactName?: string;
            priority?: 'high' | 'medium' | 'low';
            metadata?: Record<string, any>;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.add',
                this.withAuth({ addToQueueDto }, userId, projectId)
            )
        );
    }

    @Get('queue/next')
    async getNextCall(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.getNext',
                this.withAuth({}, userId, projectId)
            )
        );
    }

    @Post('queue/:queueId/assign')
    @HttpCode(HttpStatus.OK)
    async assignCallToAgent(
        @UserId() userId: string,
        @Param('queueId') queueId: string,
        @Query('projectId') projectId: string,
        @Body() body: { agentId: string }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.assign',
                this.withAuth(
                    { queueId, agentId: body.agentId },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('queue/:queueId/answered')
    @HttpCode(HttpStatus.OK)
    async markAsAnswered(
        @UserId() userId: string,
        @Param('queueId') queueId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.answered',
                this.withAuth({ queueId }, userId, projectId)
            )
        );
    }

    @Delete('queue/:queueId')
    @HttpCode(HttpStatus.OK)
    async removeFromQueue(
        @UserId() userId: string,
        @Param('queueId') queueId: string,
        @Query('projectId') projectId: string,
        @Body() body?: { reason?: string }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.remove',
                this.withAuth(
                    { queueId, reason: body?.reason },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('queue/:queueId/abandoned')
    @HttpCode(HttpStatus.OK)
    async markAsAbandoned(
        @UserId() userId: string,
        @Param('queueId') queueId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.abandoned',
                this.withAuth({ queueId }, userId, projectId)
            )
        );
    }

    @Get('queue')
    async getQueuedCalls(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('priority') priority?: 'high' | 'medium' | 'low',
        @Query('status') status?: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        const filters: any = {};
        if (priority) filters.priority = priority;
        if (status) filters.status = status;

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.getAll',
                this.withAuth({ filters }, userId, projectId)
            )
        );
    }

    @Get('queue/call/:callId/position')
    async getQueuePosition(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.getPosition',
                this.withAuth({ callId }, userId, projectId)
            )
        );
    }

    @Get('queue/stats')
    async getQueueStats(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.stats',
                this.withAuth({}, userId, projectId)
            )
        );
    }

    @Get('queue/settings')
    async getQueueSettings(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.settings.get',
                this.withAuth({}, userId, projectId)
            )
        );
    }

    @Patch('queue/settings')
    async updateQueueSettings(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body() updates: {
            maxQueueSize?: number;
            maxWaitTime?: number;
            averageHandlingTime?: number;
            priorityRoutingEnabled?: boolean;
            autoAssignEnabled?: boolean;
            callbackEnabled?: boolean;
            callbackThreshold?: number;
            holdMusicUrl?: string;
            welcomeMessage?: string;
            positionUpdateInterval?: number;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.queue.settings.update',
                this.withAuth({ updates }, userId, projectId)
            )
        );
    }

     // ============ IVR FLOW ENDPOINTS ============

    @Post('ivr/flows')
    @HttpCode(HttpStatus.CREATED)
    async createIVRFlow(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body() createFlowDto: {
            name: string;
            description?: string;
            nodes: any[];
            connections: any[];
            entryPoint: string;
            category?: string;
            settings?: any;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.create',
                this.withAuth({ createFlowDto }, userId, projectId)
            )
        );
    }

@Post('ivr/flows/template/:templateKey')
@HttpCode(HttpStatus.CREATED)
async createIVRFlowFromTemplate(
    @UserId() userId: string,
    @Param('templateKey') templateKey: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    console.log('Gateway - templateKey:', templateKey);
    console.log('Gateway - userId:', userId);
    console.log('Gateway - projectId:', projectId);

    return firstValueFrom(
        this.callCenterClient.send(
            'callcenter.ivr.flows.createFromTemplate',
            { templateKey, userId, projectId } // Pass as a plain object instead of using withAuth
        )
    );
}


    @Get('ivr/flows')
    async getAllIVRFlows(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('category') category?: string,
        @Query('isActive') isActive?: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        const filters: any = {};
        if (category) filters.category = category;
        if (isActive !== undefined) filters.isActive = isActive === 'true';

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.findAll',
                this.withAuth({ filters }, userId, projectId)
            )
        );
    }

    @Get('ivr/flows/default')
    async getDefaultIVRFlow(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.getDefault',
                this.withAuth({}, userId, projectId)
            )
        );
    }

    @Get('ivr/flows/:id')
    async getIVRFlowById(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.findOne',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Patch('ivr/flows/:id')
    async updateIVRFlow(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Body() updates: {
            name?: string;
            description?: string;
            nodes?: any[];
            connections?: any[];
            entryPoint?: string;
            category?: string;
            settings?: any;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.update',
                this.withAuth({ id, updates }, userId, projectId)
            )
        );
    }

    @Delete('ivr/flows/:id')
    @HttpCode(HttpStatus.OK)
    async deleteIVRFlow(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.delete',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Post('ivr/flows/:id/set-default')
    @HttpCode(HttpStatus.OK)
    async setDefaultIVRFlow(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.setDefault',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Post('ivr/flows/:id/toggle-active')
    @HttpCode(HttpStatus.OK)
    async toggleActiveIVRFlow(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.toggleActive',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Post('ivr/flows/:id/duplicate')
    @HttpCode(HttpStatus.CREATED)
    async duplicateIVRFlow(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.duplicate',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Get('ivr/flows/:id/analytics')
    async getIVRFlowAnalytics(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.flows.analytics',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    // ============ IVR SESSION ENDPOINTS ============

    @Post('ivr/sessions/start')
    @HttpCode(HttpStatus.CREATED)
    async startIVRSession(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body() body: {
            callId: string;
            flowId: string;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.sessions.start',
                this.withAuth(
                    { callId: body.callId, flowId: body.flowId },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('ivr/sessions/:sessionId/dtmf')
    @HttpCode(HttpStatus.OK)
    async processIVRDTMF(
        @UserId() userId: string,
        @Param('sessionId') sessionId: string,
        @Query('projectId') projectId: string,
        @Body() body: {
            digit: string;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.sessions.processDTMF',
                this.withAuth(
                    { sessionId, digit: body.digit },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('ivr/sessions/:sessionId/timeout')
    @HttpCode(HttpStatus.OK)
    async handleIVRTimeout(
        @UserId() userId: string,
        @Param('sessionId') sessionId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.sessions.handleTimeout',
                this.withAuth({ sessionId }, userId, projectId)
            )
        );
    }

    @Post('ivr/sessions/:sessionId/navigate')
    @HttpCode(HttpStatus.OK)
    async navigateIVRToNode(
        @UserId() userId: string,
        @Param('sessionId') sessionId: string,
        @Query('projectId') projectId: string,
        @Body() body: {
            nodeId: string;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.sessions.navigate',
                this.withAuth(
                    { sessionId, nodeId: body.nodeId },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('ivr/sessions/:sessionId/end')
    @HttpCode(HttpStatus.OK)
    async endIVRSession(
        @UserId() userId: string,
        @Param('sessionId') sessionId: string,
        @Query('projectId') projectId: string,
        @Body() body?: {
            status?: 'completed' | 'abandoned' | 'error';
            reason?: string;
        }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.sessions.end',
                this.withAuth(
                    {
                        sessionId,
                        status: body?.status,
                        reason: body?.reason
                    },
                    userId,
                    projectId
                )
            )
        );
    }

    @Get('ivr/sessions/call/:callId')
    async getIVRSessionByCall(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.sessions.getByCall',
                this.withAuth({ callId }, userId, projectId)
            )
        );
    }

    @Get('ivr/sessions/flow/:flowId')
    async getIVRSessionsByFlow(
        @UserId() userId: string,
        @Param('flowId') flowId: string,
        @Query('projectId') projectId: string,
        @Query('status') status?: string,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        const filters: any = {};
        if (status) filters.status = status;
        if (startDate) filters.startDate = new Date(startDate);
        if (endDate) filters.endDate = new Date(endDate);

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.sessions.getByFlow',
                this.withAuth({ flowId, filters }, userId, projectId)
            )
        );
    }

    // ============ IVR TEMPLATE ENDPOINTS ============

    @Get('ivr/templates')
    async getAllIVRTemplates(
        @UserId() userId: string
    ) {
        if (!userId)
            throw new BadRequestException('User ID is required');

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.templates.getAll',
                {}
            )
        );
    }

    @Get('ivr/templates/:name')
    async getIVRTemplateByName(
        @UserId() userId: string,
        @Param('name') name: string
    ) {
        if (!userId)
            throw new BadRequestException('User ID is required');

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.templates.getByName',
                { name }
            )
        );
    }

    @Get('ivr/templates/category/:category')
    async getIVRTemplatesByCategory(
        @UserId() userId: string,
        @Param('category') category: string
    ) {
        if (!userId)
            throw new BadRequestException('User ID is required');

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.ivr.templates.getByCategory',
                { category }
            )
        );
    }

    // ============ CONTACT ENDPOINTS ============

    @Post('contacts')
    async createContact(
        @UserId() userId: string,
        @Body() createContactDto: any,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.contacts.create',
                this.withAuth({ createContactDto }, userId, projectId)
            )
        );
    }

    @Get('contacts')
    async findAllContacts(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.contacts.findAll',
                this.withAuth({}, userId, projectId)
            )
        );
    }

    @Get('contacts/search')
    async searchContacts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query() searchDto: any
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.contacts.search',
                this.withAuth({ searchDto }, userId, projectId)
            )
        );
    }

    @Get('contacts/:id')
    async findOneContact(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.contacts.findOne',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    @Patch('contacts/:id')
    async updateContact(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string,
        @Body() updateContactDto: any
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.contacts.update',
                this.withAuth({ id, updateContactDto }, userId, projectId)
            )
        );
    }

    @Delete('contacts/:id')
    async deleteContact(
        @UserId() userId: string,
        @Param('id') id: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.contacts.delete',
                this.withAuth({ id }, userId, projectId)
            )
        );
    }

    // ============ CALL LOG ENDPOINTS ============

    @Post('logs')
    async logCall(
        @UserId() userId: string,
        @Body() logData: any,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.logs.create',
                this.withAuth(logData, userId, projectId)
            )
        );
    }

    @Get('logs')
    async findCallLogs(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query() filters?: any
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.logs.findAll',
                this.withAuth({ filters }, userId, projectId)
            )
        );
    }

    // ============ STATS ENDPOINTS ============

    @Get('stats')
    async getCallStats(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'callcenter.stats.get',
                this.withAuth({}, userId, projectId)
            )
        );
    }

    // ============ SIGNALING ENDPOINTS ============

    @Get('signaling/sip-config')
    async getSipConfig() {
        return firstValueFrom(
            this.callCenterClient.send('signaling.sip.config', {})
        );
    }

    @Post('signaling/call/initiate')
    @HttpCode(HttpStatus.CREATED)
    async initiateCall(
        @UserId() userId: string,
        @Body() createCallDto: any,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.initiate',
                this.withAuth({ createCallDto }, userId, projectId)
            )
        );
    }

    @Get('signaling/call/:callId/status')
    async getCallStatus(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.status.get',
                this.withAuth({ callId }, userId, projectId)
            )
        );
    }

    @Post('signaling/call/:callId/status')
    async updateCallStatus(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string,
        @Body() data: { status: string; duration?: number }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.status.update',
                this.withAuth(
                    { callId, status: data.status, duration: data.duration },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('signaling/call/:callId/start')
    async startCallSignaling(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.start',
                this.withAuth({ callId }, userId, projectId)
            )
        );
    }

    @Post('signaling/call/:callId/end')
    async endCallSignaling(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string,
        @Body() data: { duration?: number }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.end',
                this.withAuth(
                    { callId, duration: data.duration },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('signaling/call/:callId/log')
    async logCallSignaling(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string,
        @Body()
        data: { duration: number; notes?: string; recordingUrl?: string }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.log',
                this.withAuth(
                    {
                        callId,
                        duration: data.duration,
                        notes: data.notes,
                        recordingUrl: data.recordingUrl
                    },
                    userId,
                    projectId
                )
            )
        );
    }

    @Get('signaling/agent/connections')
    async getAgentConnections(@UserId() userId: string) {
        if (!userId) throw new BadRequestException('User ID is required');

        return firstValueFrom(
            this.callCenterClient.send('signaling.agent.connections', {
                userId
            })
        );
    }

    @Post('signaling/call/:callId/complete')
    async completeCall(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string,
        @Body() data: { duration: number }
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.completed',
                this.withAuth(
                    { callId, duration: data.duration },
                    userId,
                    projectId
                )
            )
        );
    }

    @Post('signaling/call/:callId/missed')
    async markCallMissed(
        @UserId() userId: string,
        @Param('callId') callId: string,
        @Query('projectId') projectId: string
    ) {
        if (!userId || !projectId)
            throw new BadRequestException(
                'User ID and Project ID are required'
            );

        return firstValueFrom(
            this.callCenterClient.send(
                'signaling.call.missed',
                this.withAuth({ callId }, userId, projectId)
            )
        );
    }

   // ========= NEW NOTE ROUTES (using callCenterClient) =========

@Post('notes/create')
async createNote(
    @Body() createNoteDto: any,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.create', {
            createNoteDto,
            userId,
            projectId,
            createdBy: userId
        })
    );
}

// Static routes first for notes
@Get('notes/search')
async searchNotes(
    @Query('query') query: string,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.search', {
            query,
            userId,
            projectId
        })
    );
}

@Get('notes/call/:callerId')
async getNotesByCall(
    @Param('callerId') callerId: string,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.getByCall', {
            callId: callerId,
            userId,
            projectId
        })
    );
}

@Get('notes/category/:category')
async getNotesByCategory(
    @Param('category') category: string,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.getByCategory', {
            category,
            userId,
            projectId
        })
    );
}

@Get('notes')
async getAllNotes(
    @UserId() userId: string,
    @Query('projectId') projectId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.getAll', {
            userId,
            projectId,
            limit,
            offset
        })
    );
}

@Get('notes/:noteId')
async getNoteById(
    @Param('noteId') noteId: string,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.getById', {
            noteId,
            userId,
            projectId
        })
    );
}

@Post('notes/:noteId/update')
async updateNote(
    @Param('noteId') noteId: string,
    @Body() updateNoteDto: any,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.update', {
            noteId,
            updateNoteDto,
            userId,
            projectId,
            updatedBy: userId
        })
    );
}

@Post('notes/:noteId/delete')
async deleteNote(
    @Param('noteId') noteId: string,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.delete', {
            noteId,
            userId,
            projectId
        })
    );
}

@Post('notes/:noteId/toggle-pin')
async togglePinNote(
    @Param('noteId') noteId: string,
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId)
        throw new BadRequestException(
            'User ID and Project ID are required'
        );

    return firstValueFrom(
        this.callCenterClient.send('note.togglePin', {
            noteId,
            userId,
            projectId
        })
    );
}

// ======================================================
// =================== TRUNK ROUTES =====================
// ======================================================

// ✅ STATIC ROUTE FIRST - Must come before any :trunkId routes
@Get('trunks/primary')
async getPrimaryTrunk(
  @Query('projectId') projectId: string,
  @Query('userId') userId: string,
) {
  console.log('🔥 HIT CONTROLLER', { projectId, userId });

  return await firstValueFrom(
    this.callCenterClient.send(
      'trunks.getPrimary',
      { userId, projectId },
    ),
  );
}

// ---------- List Trunks ----------
@Get('trunks')
async listTrunks(
    @UserId() userId: string,
    @Query('projectId') projectId: string,
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.findAll',
            this.withAuth({}, userId, projectId),
        ),
    );
}

@Post('trunks')
async createTrunk(@Body() body: any) {
    const { userId, projectId, ...payload } = body;

    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.create',
            this.withAuth(payload, userId, projectId),
        ),
    );
}

// ======================================================
// =================== DID ROUTES =======================
// ======================================================

// ---------- List DIDs (STATIC FIRST!) ----------
@Get('trunks/dids')
async listDids(
    @UserId() userId: string,
    @Query('projectId') projectId: string,
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.dids.findAll',
            this.withAuth({}, userId, projectId),
        ),
    );
}

// ---------- Remove DID ----------
@Delete('trunks/dids/:didId')
async removeDid(
    @Param('didId', new ParseUUIDPipe()) didId: string,
    @Query('userId') userId: string,
    @Query('projectId') projectId: string,
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.dids.remove',
            this.withAuth({ didId }, userId, projectId),
        ),
    );
}

// ======================================================
// =========== DYNAMIC TRUNK ROUTES (LAST!) =============
// ======================================================

// ---------- Add DID To Trunk ----------
@Post('trunks/:trunkId/dids')
async addDid(
    @Param('trunkId', new ParseUUIDPipe()) trunkId: string,
    @Body() body: any,
) {
    const { userId, projectId, ...payload } = body;

    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.dids.add',
            this.withAuth({ trunkId, ...payload }, userId, projectId),
        ),
    );
}

// ---------- Get One Trunk ----------
@Get('trunks/:trunkId')
async getTrunk(
    @UserId() userId: string,
    @Param('trunkId', new ParseUUIDPipe()) trunkId: string,
    @Query('projectId') projectId: string,
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.findOne',
            this.withAuth({ trunkId }, userId, projectId),
        ),
    );
}

// ---------- Update Trunk ----------
@Patch('trunks/:trunkId')
async updateTrunk(
    @UserId() userId: string,
    @Param('trunkId', new ParseUUIDPipe()) trunkId: string,
    @Body() body: any,
) {
    const { projectId, ...update } = body;

    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.update',
            this.withAuth({ trunkId, update }, userId, projectId),
        ),
    );
}

// ---------- Delete Trunk ----------
@Delete('trunks/:trunkId')
async deleteTrunk(
    @Param('trunkId', new ParseUUIDPipe()) trunkId: string,
    @Query('userId') userId: string,
    @Query('projectId') projectId: string,
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'trunks.remove',
            this.withAuth({ trunkId }, userId, projectId),
        ),
    );
}

// ======================================================
// =================== SMS ROUTES =======================
// ======================================================

// ---------- Send SMS ----------
@Post('sms/send')
async sendSMS(
  @UserId() userId: string,
  @Query('projectId') projectId: string,
  @Body() body: { to: string; message: string },
) {
  if (!userId || !projectId) {
    throw new BadRequestException('User ID and Project ID are required');
  }

  if (!body.to || !body.message) {
    throw new BadRequestException('Phone number and message are required');
  }

  return firstValueFrom(
    this.callCenterClient.send(
      'sms.send',
      this.withAuth(
        {
          to: body.to,
          message: body.message,
        },
        userId,
        projectId,
      ),
    ),
  );
}

// ---------- Get SMS History ----------
@Get('sms/history')
async getSMSHistory(
  @UserId() userId: string,
  @Query('projectId') projectId: string,
  @Query('limit') limit?: string,
) {
  if (!userId || !projectId) {
    throw new BadRequestException('User ID and Project ID are required');
  }

  return firstValueFrom(
    this.callCenterClient.send(
      'sms.history',
      this.withAuth(
        {
          limit: limit ? parseInt(limit) : 50,
        },
        userId,
        projectId,
      ),
    ),
  );
}

// ============ AUDIO TEST ENDPOINTS ============

@Get('test/asterisk')
async testAsteriskConnection(
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'callcenter.test.asterisk',
            this.withAuth({}, userId, projectId)
        )
    );
}

@Get('test/audio-files')
async checkAudioFiles(
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'callcenter.test.audioFiles',
            this.withAuth({}, userId, projectId)
        )
    );
}

@Post('test/audio-playback')
async testAudioPlayback(
    @UserId() userId: string,
    @Query('projectId') projectId: string,
    @Body() body: { message?: string }
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'callcenter.test.audioPlayback',
            this.withAuth({ message: body.message }, userId, projectId)
        )
    );
}

@Post('test/generate-audio')
async testGenerateAudio(
    @UserId() userId: string,
    @Query('projectId') projectId: string,
    @Body() body: { 
        message?: string; 
        type?: 'welcome' | 'closed' | 'not_open_yet' 
    }
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'callcenter.test.generateAudio',
            this.withAuth(
                { message: body.message, type: body.type || 'welcome' },
                userId,
                projectId
            )
        )
    );
}

@Get('test/health')
async healthCheck(
    @UserId() userId: string,
    @Query('projectId') projectId: string
) {
    if (!userId || !projectId) {
        throw new BadRequestException('User ID and Project ID are required');
    }

    return firstValueFrom(
        this.callCenterClient.send(
            'callcenter.test.health',
            this.withAuth({}, userId, projectId)
        )
    );
}

}