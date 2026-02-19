import {
    Injectable,
    NotFoundException,
    InternalServerErrorException,
    Inject,
    BadRequestException
} from '@nestjs/common';
import { AgentConfig } from '../models/agent-config.model';
import type { UpdateAgentConfigDto } from '../dto/update-agent-config.dto';
import type { UploadAvatarDto } from '../dto/upload-avatar.dto';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/sequelize';
import { CreateAgentConfigDto } from '../dto/create-agent-config.dto';
import { Agent } from '../models/agent.model';

@Injectable()
export class AgentConfigService {
    constructor(
        @InjectModel(AgentConfig)
        private readonly agentConfigModel: typeof AgentConfig,

        @InjectModel(Agent)
        private readonly agentModel: typeof Agent,

        @Inject(ConfigService)
        private readonly configService: ConfigService
    ) {}

    async createAgentConfig(
        createAgentConfigDto: CreateAgentConfigDto
    ): Promise<AgentConfig> {
        try {
            const { agentId, userId, projectId, ...configData } =
                createAgentConfigDto;

            // Optional: Check if agentId, userId, projectId exist in their respective tables
            const agentExists = await this.agentModel.findByPk(agentId);
            if (!agentExists) {
                throw new BadRequestException(
                    `Agent with ID ${agentId} not found.`
                );
            }

            // Check if a config already exists for this agent
            const existingConfig = await this.agentConfigModel.findOne({
                where: { agentId }
            });
            if (existingConfig) {
                throw new BadRequestException(
                    `Agent configuration already exists for agent ID ${agentId}.`
                );
            }

            const newConfig = await this.agentConfigModel.create({
                agentId,
                userId,
                projectId,
                ...configData
            });
            return newConfig;
        } catch (error) {
            console.error('Error creating agent config:', error);
            if (error instanceof BadRequestException) {
                throw error; // Re-throw specific bad request errors
            }
            throw new InternalServerErrorException(
                'Internal server error',
                error.message
            );
        }
    }

    async updateAgentConfig(
        configId: string,
        configData: UpdateAgentConfigDto
    ): Promise<AgentConfig> {
        try {
            const config = await this.agentConfigModel.findByPk(configId);

            if (!config) {
                throw new NotFoundException('Agent configuration not found');
            }

            await config.update(configData);
            return config; // Sequelize update returns the updated instance
        } catch (error) {
            console.error('Error updating agent config:', error);
            if (error instanceof NotFoundException) {
                throw error; // Re-throw NotFoundException as-is
            }
            throw new InternalServerErrorException(
                'Internal server error',
                error.message
            );
        }
    }

    async getAgentConfig(agentId: string): Promise<AgentConfig> {
        try {
            const config = await this.agentConfigModel.findOne({
                where: { agentId }
            });

            if (!config) {
                throw new NotFoundException(
                    `Agent configuration not found for agent ID: ${agentId}`
                );
            }

            return config;
        } catch (error) {
            console.error('Error getting agent config:', error);
            if (error instanceof NotFoundException) {
                throw error; // Re-throw NotFoundException as-is
            }
            throw new InternalServerErrorException(
                'Failed to retrieve agent configuration',
                error.message
            );
        }
    }

    async updateAvatar(
        payload: UploadAvatarDto
    ): Promise<{ message: string; url: string }> {
        try {
            const { agentConfigId, fileData, fileName } = payload;

            // Fix: Use BadRequestException instead of NotFoundException for validation
            if (!fileData) {
                throw new BadRequestException('No file data provided');
            }

            if (!fileName) {
                throw new BadRequestException('File name is required');
            }

            if (!agentConfigId) {
                throw new BadRequestException('Agent config ID is required');
            }

            // Check if the agent config exists before proceeding
            const config = await this.agentConfigModel.findByPk(agentConfigId);
            if (!config) {
                throw new NotFoundException(
                    `Agent configuration with ID ${agentConfigId} not found`
                );
            }

            // In a real application, you would upload `fileData` (base64) to a storage service
            // like Vercel Blob, AWS S3, etc., and get a public URL.
            // For this example, we'll simulate a URL based on the original logic.
            const serverUrl =
                this.configService.get<string>('SERVER_URL') ||
                'http://localhost:3000';
            // Simulate a path, in a real scenario, this would be the actual uploaded file path
            const simulatedPath = `uploads/avatars/${agentConfigId}/${fileName}`;
            const fileUrl = `${serverUrl}/${simulatedPath}`;

            config.botAvatar = fileUrl;
            config.save();

            console.log(config);

            return {
                message: 'File uploaded successfully',
                url: fileUrl
            };
        } catch (error) {
            console.error('Error uploading avatar:', error);
            if (
                error instanceof BadRequestException ||
                error instanceof NotFoundException
            ) {
                throw error; // Re-throw specific errors as-is
            }
            throw new InternalServerErrorException(
                'Failed to upload avatar',
                error.message
            );
        }
    }
}
