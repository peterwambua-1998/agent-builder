import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AgentConfigService } from './agent-config.service';
import type { UpdateAgentConfigDto } from './../dto/update-agent-config.dto';
import type { UploadAvatarDto } from './../dto/upload-avatar.dto';
import { CreateAgentConfigDto } from '../dto/create-agent-config.dto';

@Controller()
export class AgentConfigController {
    constructor(private readonly agentConfigService: AgentConfigService) {}

    @MessagePattern('agentConfig.create')
    async createAgentConfig(
        @Payload() createAgentConfigDto: CreateAgentConfigDto
    ) {
        try {
            console.log(
                'Creating agent config with data:',
                createAgentConfigDto
            );
            return await this.agentConfigService.createAgentConfig(
                createAgentConfigDto
            );
        } catch (error) {
            console.error(
                'Error creating agent config via microservice:',
                error.message
            );
            throw error;
        }
    }

    @MessagePattern('agentConfig.update')
    async updateAgentConfig(
        @Payload() data: { configId: string; dto: UpdateAgentConfigDto }
    ) {
        try {
            console.log(
                'Updating agent config:',
                data.configId,
                'with data:',
                data.dto
            );
            return await this.agentConfigService.updateAgentConfig(
                data.configId,
                data.dto
            );
        } catch (error) {
            console.error(
                'Error updating agent config via microservice:',
                error.message
            );
            throw error; // Re-throw to be handled by microservice client
        }
    }

    @MessagePattern('agentConfig.get')
    async getAgentConfig(
        @Payload()
        data: {
            agentId: string;
            userId?: string;
            projectId?: string;
        }
    ) {
        try {
            console.log('Getting agent config for agentId:', data.agentId);
            return await this.agentConfigService.getAgentConfig(data.agentId);
        } catch (error) {
            console.error(
                'Error getting agent config via microservice:',
                error.message
            );
            throw error; // Re-throw to be handled by microservice client
        }
    }

    @MessagePattern('agentConfig.updateAvatar')
    async updateAvatar(
        @Payload()
        payload: UploadAvatarDto & { userId?: string; projectId?: string }
    ) {
        try {
            console.log(
                'Updating avatar for agentConfigId:',
                payload.agentConfigId
            );
            // Extract only the fields needed by the service
            const { agentConfigId, fileData, fileName } = payload;
            return await this.agentConfigService.updateAvatar({
                agentConfigId,
                fileData,
                fileName
            });
        } catch (error) {
            console.error(
                'Error updating avatar via microservice:',
                error.message
            );
            throw error; // Re-throw to be handled by microservice client
        }
    }
}
