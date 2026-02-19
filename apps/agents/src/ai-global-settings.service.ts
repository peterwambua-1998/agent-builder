import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { AIGlobalSettings } from './models/ai-global-settings.model';
import {
    CreateAIGlobalSettingsDto,
    UpdateAIGlobalSettingsDto,
    AIGlobalSettingsResponseDto
} from './dto/ai-global-settings.dto';

@Injectable()
export class AIGlobalSettingsService {
    constructor(
        @InjectModel(AIGlobalSettings)
        private aiGlobalSettingsModel: typeof AIGlobalSettings
    ) {}

    async findByAgentId(
        agentId: string
    ): Promise<AIGlobalSettingsResponseDto | null> {
        const settings = await this.aiGlobalSettingsModel.findOne({
            where: { agentId }
        });
        return settings ? this.toResponseDto(settings) : null;
    }

    async findOne(id: string): Promise<AIGlobalSettingsResponseDto> {
        const settings = await this.aiGlobalSettingsModel.findByPk(id);
        if (!settings) {
            throw new NotFoundException(
                `AI Global Settings with ID ${id} not found`
            );
        }
        return this.toResponseDto(settings);
    }

    async create(
        createAIGlobalSettingsDto: CreateAIGlobalSettingsDto
    ): Promise<AIGlobalSettingsResponseDto> {
        const settings = await this.aiGlobalSettingsModel.create(
            createAIGlobalSettingsDto as any
        );
        return this.toResponseDto(settings);
    }

    async update(
        id: string,
        updateAIGlobalSettingsDto: UpdateAIGlobalSettingsDto
    ): Promise<AIGlobalSettingsResponseDto> {
        const [updateCount, settings] = await this.aiGlobalSettingsModel.update(
            updateAIGlobalSettingsDto,
            {
                where: { id },
                returning: true
            }
        );

        if (updateCount === 0) {
            throw new NotFoundException(
                `AI Global Settings with ID ${id} not found`
            );
        }

        return this.toResponseDto(settings[0]);
    }

    async updateByAgentId(
        agentId: string,
        updateAIGlobalSettingsDto: any
    ): Promise<any> {
        // First try to find existing settings
        try {
            const existingSettings = await this.aiGlobalSettingsModel.findOne({
                where: { agentId }
            });

            if (existingSettings) {
                // Update existing settings
                const [, settings] = await this.aiGlobalSettingsModel.update(
                    updateAIGlobalSettingsDto,
                    {
                        where: { agentId },
                        returning: true
                    }
                );

                return this.toResponseDto(settings[0]);
            } else {
                // Create new settings if none exist
                const newSettings = await this.aiGlobalSettingsModel.create({
                    agentId,
                    ...updateAIGlobalSettingsDto
                });

                return this.toResponseDto(newSettings);
            }
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async remove(id: string): Promise<{ deleted: boolean }> {
        const deleted = await this.aiGlobalSettingsModel.destroy({
            where: { id }
        });

        if (deleted === 0) {
            throw new NotFoundException(
                `AI Global Settings with ID ${id} not found`
            );
        }
        return { deleted: true };
    }

    private toResponseDto(
        settings: AIGlobalSettings
    ): AIGlobalSettingsResponseDto {
        return {
            id: settings.id,
            agentId: settings.agentId,
            businessName: settings.businessName,
            aiModel: settings.aiModel,
            aiLanguage: settings.aiLanguage,
            temperature: settings.temperature,
            createdAt: settings.createdAt,
            updatedAt: settings.updatedAt
        };
    }
}
