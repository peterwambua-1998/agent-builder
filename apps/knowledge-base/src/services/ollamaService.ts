import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { exec } from 'child_process';
import { InjectModel } from '@nestjs/sequelize';
import { OllamaModel } from '../models/ollama-models';
import { promisify } from 'util';

interface IOllamaModel {
    name: string;
    size?: string;
}

const execAsync = promisify(exec);

@Injectable()
export class OllamaService {
    private readonly logger = new Logger(OllamaService.name);

    constructor(
        private readonly httpService: HttpService,
        @InjectModel(OllamaModel)
        private readonly ollamaModelRepo: typeof OllamaModel
    ) {}

    async getModelInfo(modelName: string) {
        try {
            const res = await firstValueFrom(
                this.httpService.get('http://localhost:11434/api/tags')
            );

            const models = res.data.models || [];
            return models.find((m) => m.name === modelName) || null;
        } catch (error) {
            this.logger.error('Failed to fetch model tags', error);
            return null;
        }
    }

    /** Install a model */
    async installModel(modelName: string): Promise<{ message: string }> {
        return new Promise((resolve, reject) => {
            this.logger.log(`Installing Ollama model: ${modelName}`);

            exec(`ollama pull ${modelName}`, async (error, stdout, stderr) => {
                if (error) {
                    this.logger.error(
                        `Failed to install model "${modelName}": ${stderr || error.message}`
                    );
                    return reject(stderr || error.message);
                }

                this.logger.log(`Successfully installed model: ${modelName}`);
                const modelInfo = await this.getModelInfo(modelName);
                const isEmbed = this.isEmbeddingModel(modelName);
                const modelType = isEmbed ? 'embed' : 'non-embed';
                // ⬇️ Save to DB (create or update)
                await this.ollamaModelRepo.upsert({
                    name: modelName,
                    model: modelName,
                    isActive: false,
                    modelType,
                    size: modelInfo.size
                });

                resolve({
                    message: `Model "${modelName}" installed successfully.`
                });
            });
        });
    }

    /** Uninstall a model */
    async uninstallModel(modelName: string): Promise<{ message: string }> {
        return new Promise((resolve, reject) => {
            this.logger.log(`Uninstalling Ollama model: ${modelName}`);

            exec(`ollama rm ${modelName}`, async (error, stdout, stderr) => {
                if (error) {
                    this.logger.error(
                        `Failed to uninstall model "${modelName}": ${stderr || error.message}`
                    );
                    return reject(stderr || error.message);
                }

                this.logger.log(`Successfully uninstalled model: ${modelName}`);

                // OPTION A: Delete model from DB (recommended)
                await this.ollamaModelRepo.destroy({
                    where: { name: modelName }
                });

                resolve({
                    message: `Model "${modelName}" uninstalled successfully.`
                });
            });
        });
    }

    /** List installed models */
    async listModels(filter?: 'embed' | 'non-embed') {
        try {
            const res = await this.ollamaModelRepo.findAll({
                where: {
                    modelType: filter
                }
            });

            return res;
        } catch (error: any) {
            this.logger.error(
                `Failed to fetch Ollama models: ${error.message}`
            );
            throw error;
        }
    }

    /** Check if a model is an embedding model */
    private isEmbeddingModel(modelName: string): boolean {
        const embeddingKeywords = [
            'embed',
            'nomic-embed',
            'mxbai-embed',
            'bge-',
            'e5-',
            'gte-',
            'instructor',
            'all-minilm',
            'sentence'
        ];

        const lowerName = modelName.toLowerCase();
        return embeddingKeywords.some((keyword) => lowerName.includes(keyword));
    }

    /** Fetch installed models using `ollama list` */
    private async getInstalledModels(): Promise<
        { name: string; size: number }[]
    > {
        try {
            const res = await firstValueFrom(
                this.httpService.get('http://localhost:11434/api/tags')
            );
            const models = res?.data?.models || [];
            return models;
        } catch (error) {
            this.logger.error('Failed to fetch installed Ollama models', error);
            return [];
        }
    }

    /** Seed models into DB */
    async seed() {
        try {
            this.logger.log('Fetching installed Ollama models...');
            const installedModels = await this.getInstalledModels();

            for (const model of installedModels) {
                const isEmbed = this.isEmbeddingModel(model.name);

                await OllamaModel.upsert({
                    name: model.name,
                    model: model.name,
                    size: model.size || 0,
                    modelType: isEmbed ? 'embed' : 'non-embed',
                    isActive: false
                });

                this.logger.log(
                    `Saved model: ${model.name} as ${isEmbed ? 'embed' : 'non-embed'}`
                );
            }

            this.logger.log('Ollama models seeding completed.');
        } catch (error) {
            this.logger.error('Failed to seed Ollama models', error);
        }
    }
}
