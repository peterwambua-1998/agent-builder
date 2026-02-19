import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { CallCenterService } from '../services/call-center.service';
import { Controller } from '@nestjs/common';
import { QueueService } from '../services/queue.service';
import { IVRService } from '../services/ivr.service';

@Controller()
export class CallCenterController {
    constructor(
        private readonly callCenterService: CallCenterService,
        private readonly queueService: QueueService,
        private readonly ivrService: IVRService,
    ) {}

    // ============ CALL PATTERNS ============

    @MessagePattern('callcenter.calls.create')
    async createCall(payload: any) {
        try {
            const { createCallDto, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.createCall(
                createCallDto,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error creating call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.calls.findAll')
    async findAllCalls(payload: any) {
        try {
            const { userId, projectId, filters } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.findAllCalls(
                userId,
                projectId,
                filters
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching calls',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.calls.findOne')
    async findOneCall(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.findCallById(
                id,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.calls.update')
    async updateCall(payload: any) {
        try {
            const { id, updateCallDto, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.updateCall(
                id,
                updateCallDto,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error updating call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.calls.delete')
    async deleteCall(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            await this.callCenterService.deleteCall(id, userId, projectId);
            return { success: true };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error deleting call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.calls.start')
    async startCall(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.startCall(
                id,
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

    @MessagePattern('callcenter.calls.activate')
    async activateCall(payload: any) {
        try {
            const { id, userId, projectId } = payload;

            if (!id) {
                throw new RpcException({
                    message: 'Call ID is required',
                    statusCode: 400
                });
            }

            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }

            return await this.callCenterService.activateCall(
                id,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error activating call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.calls.end')
    async endCall(payload: any) {
        try {
            const { id, userId, projectId, duration } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.endCall(
                id,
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

    // ============ MUTE PATTERN ============

    @MessagePattern('callcenter.calls.mute')
    async muteCall(payload: any) {
        try {
            const { id, mute, userId, projectId } = payload;
            
            if (!id) {
                throw new RpcException({
                    message: 'Call ID is required',
                    statusCode: 400
                });
            }

            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }

            if (typeof mute !== 'boolean') {
                throw new RpcException({
                    message: 'Mute parameter must be a boolean',
                    statusCode: 400
                });
            }

            return await this.callCenterService.muteCall(
                id,
                mute,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error muting call',
                statusCode: error.statusCode || 500
            });
        }
    }

    // ============ HOLD PATTERN ============

    @MessagePattern('callcenter.calls.hold')
    async holdCall(payload: any) {
        try {
            const { id, hold, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.holdCall(
                id,
                hold,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error holding call',
                statusCode: error.statusCode || 500
            });
        }
    }

    // ============ DTMF PATTERN ============

    @MessagePattern('callcenter.calls.dtmf')
    async sendDTMF(payload: any) {
        try {
            const { callId, digits, userId, projectId } = payload;
            
            if (!callId) {
                throw new RpcException({
                    message: 'Call ID is required',
                    statusCode: 400
                });
            }

            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }

            if (!digits || typeof digits !== 'string') {
                throw new RpcException({
                    message: 'Valid DTMF digits are required',
                    statusCode: 400
                });
            }

            // Validate DTMF digits (0-9, *, #, A-D)
            const validDTMF = /^[0-9*#A-D]+$/;
            if (!validDTMF.test(digits)) {
                throw new RpcException({
                    message: 'Invalid DTMF digits. Use 0-9, *, #, A-D only',
                    statusCode: 400
                });
            }

            return await this.callCenterService.sendDTMF(
                callId,
                digits,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error sending DTMF',
                statusCode: error.statusCode || 500
            });
        }
    }

    // ============ RECORDING PATTERNS ============

    @MessagePattern('callcenter.recordings.start')
    async startRecording(payload: any) {
        try {
            const { callId, userId, projectId, createRecordingDto } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.startRecording(
                callId,
                userId,
                projectId,
                createRecordingDto
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error starting recording',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.recordings.stop')
    async stopRecording(payload: any) {
        try {
            const { callId, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.stopRecording(
                callId,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error stopping recording',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.recordings.findAll')
    async findAllRecordings(payload: any) {
        try {
            const { userId, projectId, callId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.findAllRecordings(
                userId,
                projectId,
                callId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching recordings',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.recordings.findOne')
    async findOneRecording(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.findRecordingById(
                id,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching recording',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.recordings.delete')
    async deleteRecording(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            await this.callCenterService.deleteRecording(id, userId, projectId);
            return { success: true };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error deleting recording',
                statusCode: error.statusCode || 500
            });
        }
    }

    
    // ============ CONTACT PATTERNS ============

    @MessagePattern('callcenter.contacts.create')
    async createContact(payload: any) {
        try {
            const { createContactDto, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.createContact(
                createContactDto,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error creating contact',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.contacts.findAll')
    async findAllContacts(payload: any) {
        try {
            const { userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.findAllContacts(
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching contacts',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.contacts.search')
    async searchContacts(payload: any) {
        try {
            const { searchDto, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.searchContacts(
                searchDto,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error searching contacts',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.contacts.findOne')
    async findOneContact(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.findContactById(
                id,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching contact',
                statusCode: error.statusCode || 500
            });
        }
    }

      @MessagePattern('callcenter.audio.regenerate')
    async regenerateAudioMessages(payload: any) {
        try {
            const { userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.regenerateAudioMessages(
                projectId,
                userId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error regenerating audio messages',
                statusCode: error.statusCode || 500
            });
        }
    }
    
    @MessagePattern('callcenter.contacts.update')
    async updateContact(payload: any) {
        try {
            const { id, updateContactDto, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.updateContact(
                id,
                updateContactDto,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error updating contact',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.contacts.delete')
    async deleteContact(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            await this.callCenterService.deleteContact(id, userId, projectId);
            return { success: true };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error deleting contact',
                statusCode: error.statusCode || 500
            });
        }
    }

    // ============ CALL LOG PATTERNS ============

    @MessagePattern('callcenter.logs.create')
    async logCall(payload: any) {
        try {
            const {
                callId,
                userId,
                projectId,
                phoneNumber,
                direction,
                duration,
                agentId,
                recordingUrl,
                notes,
                status
            } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.logCall({
                callId,
                userId,
                projectId,
                phoneNumber,
                direction,
                duration,
                agentId,
                recordingUrl,
                notes,
                status
            });
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error logging call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.logs.findAll')
    async findCallLogs(payload: any) {
        try {
            const { userId, projectId, filters } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.findCallLogs(
                userId,
                projectId,
                filters
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching call logs',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.stats.get')
    async getCallStats(payload: any) {
        try {
            const { userId, projectId } = payload;
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }
            return await this.callCenterService.getCallStats(userId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching call stats',
                statusCode: error.statusCode || 500
            });
        }
    }

     @MessagePattern('callcenter.queue.add')
    async addToQueue(payload: any) {
        try {
            const { addToQueueDto, userId, projectId } = payload;
            
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }

            return await this.queueService.addToQueue(
                addToQueueDto,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error adding call to queue',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.getNext')
    async getNextCall(payload: any) {
        try {
            const { projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.getNextCall(projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error getting next call',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.assign')
    async assignCallToAgent(payload: any) {
        try {
            const { queueId, agentId, userId, projectId } = payload;
            
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }

            if (!queueId || !agentId) {
                throw new RpcException({
                    message: 'Queue ID and Agent ID are required',
                    statusCode: 400
                });
            }

            return await this.queueService.assignCallToAgent(
                queueId,
                agentId,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error assigning call to agent',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.answered')
    async markAsAnswered(payload: any) {
        try {
            const { queueId, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!queueId) {
                throw new RpcException({
                    message: 'Queue ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.markAsAnswered(queueId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error marking call as answered',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.remove')
    async removeFromQueue(payload: any) {
        try {
            const { queueId, reason, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!queueId) {
                throw new RpcException({
                    message: 'Queue ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.removeFromQueue(
                queueId,
                reason || 'Manually removed',
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error removing call from queue',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.abandoned')
    async markAsAbandoned(payload: any) {
        try {
            const { queueId, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!queueId) {
                throw new RpcException({
                    message: 'Queue ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.markAsAbandoned(queueId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error marking call as abandoned',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.getAll')
    async getQueuedCalls(payload: any) {
        try {
            const { projectId, filters } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.getQueuedCalls(projectId, filters);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching queued calls',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.getPosition')
    async getQueuePosition(payload: any) {
        try {
            const { callId, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!callId) {
                throw new RpcException({
                    message: 'Call ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.getQueuePosition(callId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error getting queue position',
                statusCode: error.statusCode || 500
            });
        }
    }


    @MessagePattern('callcenter.queue.settings.get')
    async getQueueSettings(payload: any) {
        try {
            const { projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.getOrCreateSettings(projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching queue settings',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.queue.settings.update')
    async updateQueueSettings(payload: any) {
        try {
            const { projectId, updates } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            return await this.queueService.updateSettings(projectId, updates);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error updating queue settings',
                statusCode: error.statusCode || 500
            });
        }
    }
     // ============ IVR FLOW PATTERNS ============

    @MessagePattern('callcenter.ivr.flows.create')
    async createIVRFlow(payload: any) {
        try {
            const { createFlowDto, userId, projectId } = payload;
            
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }

            return await this.ivrService.createFlow(
                createFlowDto,
                userId,
                projectId
            );
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error creating IVR flow',
                statusCode: error.statusCode || 500
            });
        }
    }

@MessagePattern('callcenter.ivr.flows.createFromTemplate')
async createIVRFlowFromTemplate(@Payload() data: any) {
    try {
        const { templateKey, userId, projectId } = data;
        
        console.log('Creating flow from template key:', templateKey);
        
        const { getTemplateByKey } = await import('../config/ivr-templates');
        const template = getTemplateByKey(templateKey);
        
        if (!template) {
            const { IVR_TEMPLATES } = await import('../config/ivr-templates');
            throw new RpcException({
                statusCode: 404,
                message: `Template "${templateKey}" not found. Available templates: ${Object.keys(IVR_TEMPLATES).join(', ')}`
            });
        }
        
        // Create the DTO for createFlow method
        const flowDto = {
            name: template.name,
            description: template.description,
            category: template.category,
            nodes: template.nodes,
            connections: template.connections,
            entryPoint: template.entryPoint,
            // settings: template.settings || {}
        };
        
        // Call createFlow with correct arguments: dto, userId, projectId
        const flow = await this.ivrService.createFlow(flowDto, userId, projectId);
        
        return { success: true, data: flow };
    } catch (error) {
        console.error('Error creating flow from template:', error);
        throw new RpcException({
            message: error.message || 'Error creating IVR flow from template',
            statusCode: error.statusCode || 500
        });
    }
}

    @MessagePattern('callcenter.ivr.flows.findAll')
    async findAllIVRFlows(payload: any) {
        try {
            const { projectId, filters } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.getFlows(projectId, filters);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR flows',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.findOne')
    async findOneIVRFlow(payload: any) {
        try {
            const { id, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!id) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.getFlowById(id, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR flow',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.getDefault')
    async getDefaultIVRFlow(payload: any) {
        try {
            const { projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.getDefaultFlow(projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching default IVR flow',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.update')
    async updateIVRFlow(payload: any) {
        try {
            const { id, updates, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!id) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.updateFlow(id, updates, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error updating IVR flow',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.delete')
    async deleteIVRFlow(payload: any) {
        try {
            const { id, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!id) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            await this.ivrService.deleteFlow(id, projectId);
            return { success: true };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error deleting IVR flow',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.setDefault')
    async setDefaultIVRFlow(payload: any) {
        try {
            const { id, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!id) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.setDefaultFlow(id, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error setting default IVR flow',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.toggleActive')
    async toggleActiveIVRFlow(payload: any) {
        try {
            const { id, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!id) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.toggleActive(id, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error toggling IVR flow active status',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.duplicate')
    async duplicateIVRFlow(payload: any) {
        try {
            const { id, userId, projectId } = payload;
            
            if (!userId || !projectId) {
                throw new RpcException({
                    message: 'User ID and Project ID are required',
                    statusCode: 400
                });
            }

            if (!id) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.duplicateFlow(id, userId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error duplicating IVR flow',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.flows.analytics')
    async getIVRFlowAnalytics(payload: any) {
        try {
            const { id, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!id) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.getFlowAnalytics(id, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR flow analytics',
                statusCode: error.statusCode || 500
            });
        }
    }

    // ============ IVR SESSION PATTERNS ============

    @MessagePattern('callcenter.ivr.sessions.start')
    async startIVRSession(payload: any) {
        try {
            const { callId, flowId, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!callId || !flowId) {
                throw new RpcException({
                    message: 'Call ID and Flow ID are required',
                    statusCode: 400
                });
            }

            return await this.ivrService.startSession(callId, flowId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error starting IVR session',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.sessions.processDTMF')
    async processIVRDTMF(payload: any) {
        try {
            const { sessionId, digit, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!sessionId) {
                throw new RpcException({
                    message: 'Session ID is required',
                    statusCode: 400
                });
            }

            if (!digit || typeof digit !== 'string') {
                throw new RpcException({
                    message: 'Valid DTMF digit is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.processDTMF(sessionId, digit, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error processing DTMF',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.sessions.handleTimeout')
    async handleIVRTimeout(payload: any) {
        try {
            const { sessionId, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!sessionId) {
                throw new RpcException({
                    message: 'Session ID is required',
                    statusCode: 400
                });
            }

            await this.ivrService.handleTimeout(sessionId, projectId);
            return { success: true };
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error handling timeout',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.sessions.navigate')
    async navigateIVRToNode(payload: any) {
        try {
            const { sessionId, nodeId, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!sessionId || !nodeId) {
                throw new RpcException({
                    message: 'Session ID and Node ID are required',
                    statusCode: 400
                });
            }

            return await this.ivrService.navigateToNode(sessionId, nodeId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error navigating to node',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.sessions.end')
    async endIVRSession(payload: any) {
        try {
            const { sessionId, projectId, status, reason } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!sessionId) {
                throw new RpcException({
                    message: 'Session ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.endSession(sessionId, projectId, status, reason);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error ending IVR session',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.sessions.getByCall')
    async getIVRSessionByCall(payload: any) {
        try {
            const { callId, projectId } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!callId) {
                throw new RpcException({
                    message: 'Call ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.getSessionByCallId(callId, projectId);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR session',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.sessions.getByFlow')
    async getIVRSessionsByFlow(payload: any) {
        try {
            const { flowId, projectId, filters } = payload;
            
            if (!projectId) {
                throw new RpcException({
                    message: 'Project ID is required',
                    statusCode: 400
                });
            }

            if (!flowId) {
                throw new RpcException({
                    message: 'Flow ID is required',
                    statusCode: 400
                });
            }

            return await this.ivrService.getSessionsByFlow(flowId, projectId, filters);
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR sessions',
                statusCode: error.statusCode || 500
            });
        }
    }

    // ============ IVR TEMPLATE PATTERNS ============

    @MessagePattern('callcenter.ivr.templates.getAll')
    async getAllIVRTemplates(payload: any) {
        try {
            const { getAllTemplates } = await import('../config/ivr-templates');
            return getAllTemplates(); // Now returns templates with keys
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR templates',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.templates.getByName')
    async getIVRTemplateByName(payload: any) {
        try {
            const { name } = payload;
            
            if (!name) {
                throw new RpcException({
                    message: 'Template name is required',
                    statusCode: 400
                });
            }

            const { IVR_TEMPLATES } = await import('../config/ivr-templates');
            const template = IVR_TEMPLATES[name];

            if (!template) {
                throw new RpcException({
                    message: 'Template not found',
                    statusCode: 404
                });
            }

            return template;
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR template',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('callcenter.ivr.templates.getByCategory')
    async getIVRTemplatesByCategory(payload: any) {
        try {
            const { category } = payload;
            
            if (!category) {
                throw new RpcException({
                    message: 'Category is required',
                    statusCode: 400
                });
            }

            const { IVR_TEMPLATES } = await import('../config/ivr-templates');
            const templates = Object.values(IVR_TEMPLATES).filter(
                (t: any) => t.category === category
            );

            return templates;
        } catch (error) {
            throw new RpcException({
                message: error.message || 'Error fetching IVR templates by category',
                statusCode: error.statusCode || 500
            });
        }
    }

    
}