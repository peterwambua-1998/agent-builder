import { MessagePattern, RpcException } from '@nestjs/microservices';
import { CallCenterService } from '../services/call-center.service';
import { SipGatewayService } from '../services/sip-gateway.service';
import { Controller } from '@nestjs/common';

@Controller()
export class CallSignalingController {
    constructor(
        private readonly callCenterService: CallCenterService,
        private readonly sipGatewayService: SipGatewayService
    ) {}

    // ============ SIGNALING PATTERNS ============

    @MessagePattern('signaling.sip.config')
    async getSipConfig(payload: any) {
        try {
            return this.sipGatewayService.getSipConfig();
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching SIP config',
                statusCode: error.statusCode || 500
            });
        }
    }

  @MessagePattern('signaling.call.initiate')
async initiateCall(payload: any) {
    try {
        const { createCallDto, userId, projectId } = payload;

        if (!userId || !projectId) {
            throw new RpcException({
                message: 'User ID and Project ID are required',
                statusCode: 400
            });
        }

        const call = await this.callCenterService.createCall(createCallDto, userId, projectId);

        // Determine callId safely
        const callId = 'id' in call ? call.id : call.callId;

        return {
            success: true,
            callId,
            message: 'Call initiated successfully'
        };
    } catch (error) {
        throw new RpcException({
            message: error.message || 'Error initiating call',
            statusCode: error.statusCode || 500
        });
    }
}


    @MessagePattern('signaling.call.status.get')
    async getCallStatus(payload: any) {
        try {
            const { callId, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            const call = await this.callCenterService.findCallById(
                callId,
                userId,
                projectId
            );
            return {
                callId: call.id,
                status: call.status,
                duration: call.duration,
                startedAt: call.startedAt,
                endedAt: call.endedAt
            };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching call status',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('signaling.call.status.update')
    async updateCallStatus(payload: any) {
        try {
            const { callId, status, duration, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            const call = await this.callCenterService.updateCall(
                callId,
                {
                    status,
                    duration
                    // endedAt: status === "completed" ? new Date() : undefined,
                },
                userId,
                projectId
            );
            return {
                success: true,
                call
            };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error updating call status',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('signaling.call.log')
    async logCall(payload: any) {
        try {
            const { callId, userId, projectId, duration, notes, recordingUrl } =
                payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            const callLog = await this.callCenterService.logCall({
                callId,
                userId,
                projectId,
                duration,
                notes,
                recordingUrl,
                status: 'completed'
            });
            return {
                success: true,
                logId: callLog.id,
                message: 'Call logged successfully'
            };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error logging call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('signaling.agent.connections')
    async getAgentConnections(payload: any) {
        try {
            const { userId } = payload;
            if (!userId) {
                throw new RpcException({
                    message: 'User ID is required',
                    statusCode: 400
                });
            }
            const connections =
                this.sipGatewayService.getUserConnections(userId);
            return {
                userId,
                connections,
                activeCount: connections.length
            };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching agent connections',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('signaling.call.start')
    async startCall(payload: any) {
        try {
            const { callId, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.startCall(
                callId,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error starting call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('signaling.call.end')
    async endCall(payload: any) {
        try {
            const { callId, userId, projectId, duration } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.endCall(
                callId,
                userId,
                projectId,
                duration
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error ending call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('signaling.call.completed')
    async handleCallCompleted(payload: any) {
        try {
            const { callId, userId, projectId, duration } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.updateCall(
                callId,
                {
                    status: 'completed',
                    duration
                    // endedAt: new Date(),
                },
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error completing call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('signaling.call.missed')
    async handleCallMissed(payload: any) {
        try {
            const { callId, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.updateCall(
                callId,
                {
                    status: 'missed'
                    // endedAt: new Date(),
                },
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error marking call as missed',
                statusCode: error.statusCode || 500
            });
        }
    }
}
