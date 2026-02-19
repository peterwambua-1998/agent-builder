import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Intent } from './models/intent.model';
import { Phrases } from './models/phrases.model';
import { CreateIntentDto, UpdateIntentDto } from './dto/intent.dto';

@Injectable()
export class IntentsService {
    constructor(
        @InjectModel(Intent)
        private intentModel: typeof Intent,
        @InjectModel(Phrases)
        private phrasesModel: typeof Phrases
    ) {}

    async create(createIntentDto: CreateIntentDto) {
        const { phrases, ...intentData } = createIntentDto;

        // Create the intent
        const intent = await this.intentModel.create(intentData);

        // Create phrases for the intent
        if (phrases && phrases.length > 0) {
            const phrasesData = phrases.map((phrase) => ({
                intentId: intent.id,
                phrase: phrase.trim()
            }));

            await this.phrasesModel.bulkCreate(phrasesData);
        }

        // Return the intent with its phrases
        return this.findOne(intent.id);
    }

    async findAll(agentId: string) {
        return this.intentModel.findAll({
            where: { agentId },
            include: [
                {
                    model: this.phrasesModel,
                    as: 'phrases'
                }
            ],
            order: [['createdAt', 'DESC']]
        });
    }

    async findOne(id: string) {
        const intent = await this.intentModel.findByPk(id, {
            include: [
                {
                    model: this.phrasesModel,
                    as: 'phrases'
                }
            ]
        });

        if (!intent) {
            throw new NotFoundException(`Intent with ID ${id} not found`);
        }

        return intent;
    }

    async update(id: string, updateIntentDto: UpdateIntentDto) {
        const { phrases, ...intentData } = updateIntentDto;

        const intent = await this.intentModel.findByPk(id);
        if (!intent) {
            throw new NotFoundException(`Intent with ID ${id} not found`);
        }

        // Update intent data
        if (Object.keys(intentData).length > 0) {
            await intent.update(intentData);
        }

        // Update phrases if provided
        if (phrases) {
            // Remove existing phrases
            await this.phrasesModel.destroy({
                where: { intentId: id }
            });

            // Create new phrases
            if (phrases.length > 0) {
                const phrasesData = phrases.map((phrase) => ({
                    intentId: id,
                    phrase: phrase.trim()
                }));

                await this.phrasesModel.bulkCreate(phrasesData);
            }
        }

        // Return updated intent with phrases
        return this.findOne(id);
    }

    async remove(id: string) {
        const intent = await this.intentModel.findByPk(id);
        if (!intent) {
            throw new NotFoundException(`Intent with ID ${id} not found`);
        }

        // Delete associated phrases first (CASCADE should handle this, but being explicit)
        await this.phrasesModel.destroy({
            where: { intentId: id }
        });

        // Delete the intent
        await intent.destroy();

        return { message: `Intent with ID ${id} has been removed` };
    }
}
