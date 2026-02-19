import { Injectable, NotFoundException, InternalServerErrorException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreateTicketPromptDto, UpdateTicketPromptDto } from '../dto/create-ticket-prompt.dto';
import { DEFAULT_ENHANCEMENT_PROMPT, DEFAULT_RECOMMENDATION_PROMPT, TicketPrompt } from '../models';

@Injectable()
export class TicketPromptService {
    private readonly logger = new Logger(TicketPromptService.name);

    constructor(
        @InjectModel(TicketPrompt)
        private readonly promptModel: typeof TicketPrompt,
    ) { }

    /* ---------------- CREATE ---------------- */
    async create(dto: CreateTicketPromptDto): Promise<TicketPrompt> {
        try {
            const prompt = await this.promptModel.create({ ...dto });
            this.logger.log(`TicketPrompt created with ID ${prompt.id}`);
            return prompt;
        } catch (error) {
            this.logger.error('Failed to create TicketPrompt', error.stack);
            throw new InternalServerErrorException('Failed to create ticket prompt');
        }
    }

    /* ---------------- READ ---------------- */
    async findAll(): Promise<TicketPrompt[]> {
        try {
            const prompts = await this.promptModel.findAll({
                order: [['createdAt', 'DESC']],
            });
            this.logger.log(`Retrieved ${prompts.length} ticket prompts`);
            return prompts;
        } catch (error) {
            this.logger.error('Failed to retrieve TicketPrompts', error.stack);
            throw new InternalServerErrorException('Failed to retrieve ticket prompts');
        }
    }

    async findOne(id: string): Promise<TicketPrompt> {
        try {
            const prompt = await this.promptModel.findByPk(id);
            if (!prompt) {
                this.logger.warn(`TicketPrompt not found with ID ${id}`);
                throw new NotFoundException('Ticket prompt not found');
            }
            this.logger.log(`Retrieved TicketPrompt with ID ${id}`);
            return prompt;
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            this.logger.error(`Failed to retrieve TicketPrompt with ID ${id}`, error.stack);
            throw new InternalServerErrorException('Failed to retrieve ticket prompt');
        }
    }

    /**
     * Get or create prompt for project
     */
    async findByProject(projectId: string, user_id?: string) {
        try {
            const [projectPrompt] = await this.promptModel.findOrCreate({
                where: { project_id: projectId },
                defaults: {
                    recommendationPrompt: DEFAULT_RECOMMENDATION_PROMPT,
                    enhancementPrompt: DEFAULT_ENHANCEMENT_PROMPT,
                    project_id: projectId,
                    tone: 'formal',
                    user_id
                },
            });
            this.logger.log(`Retrieved or created TicketPrompt for project ${projectId}`);
            return projectPrompt;
        } catch (error) {
            this.logger.error(`Failed to find or create TicketPrompt for project ${projectId}`, error.stack);
            throw new InternalServerErrorException('Failed to get project ticket prompt');
        }
    }

    /* ---------------- UPDATE ---------------- */
    async update(
        id: string,
        dto: UpdateTicketPromptDto,
    ): Promise<TicketPrompt> {
        try {
            const prompt = await this.findByProject(id, dto.user_id);

            await prompt.update(dto);
            this.logger.log(`Updated TicketPrompt with ID ${id}`);
            return prompt;
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            this.logger.error(`Failed to update TicketPrompt with ID ${id}`, error.stack);
            throw new InternalServerErrorException('Failed to update ticket prompt');
        }
    }

    /* ---------------- DELETE ---------------- */
    async remove(id: string): Promise<void> {
        try {
            const prompt = await this.findOne(id);
            await prompt.destroy();
            this.logger.log(`Deleted TicketPrompt with ID ${id}`);
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            this.logger.error(`Failed to delete TicketPrompt with ID ${id}`, error.stack);
            throw new InternalServerErrorException('Failed to delete ticket prompt');
        }
    }
}
