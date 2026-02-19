import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { OllamaService } from '../services/ollamaService';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Controller()
export class OllamaController {
    private readonly logger = new Logger(OllamaController.name);

    constructor(
        private readonly ollamaService: OllamaService,
        @InjectQueue('document-queue')
        private readonly documentQueue: Queue
    ) { }

    @MessagePattern('ollama_install_model')
    async queueInstallModel(
        @Payload() payload: { modelName: string; userId: string }
    ) {
        this.logger.log(`Queueing install job for model: ${payload.modelName}`);

        const job = await this.documentQueue.add(
            'install',
            {
                name: payload.modelName,
                userId: payload.userId
            },
            {
                //attempts: 1,
                removeOnComplete: true,
                removeOnFail: false
            }
        );

        return {
            message: 'Install job queued',
            jobId: job.id,
            status: 'queued'
        };
    }

    /** -----------------------------------
     * Uninstall Model (queued)
     * ----------------------------------- */
    @MessagePattern('ollama_uninstall_model')
    async queueUninstallModel(
        @Payload() payload: { modelName: string; userId: string }
    ) {
        this.logger.log(
            `Queueing uninstall job for model: ${payload.modelName}`
        );

        const job = await this.documentQueue.add(
            'uninstall',
            {
                name: payload.modelName,
                userId: payload.userId
            },
            {
                attempts: 1,
                removeOnComplete: true,
                removeOnFail: false
            }
        );

        return {
            message: 'Uninstall job queued',
            jobId: job.id,
            status: 'queued'
        };
    }
    /** -----------------------------------
     * List installed models
     * Payload: none
     * ----------------------------------- */
    @MessagePattern('ollama_list_models')
    async listModels(data: { filter?: string }) {
        this.logger.log('Fetching installed Ollama models');

        // Validate and cast to literal union type
        const filter: 'embed' | 'non-embed' | undefined =
            data.filter === 'embed'
                ? 'embed'
                : data.filter === 'non-embed'
                    ? 'non-embed'
                    : undefined;

        return this.ollamaService.listModels(filter);
    }
}
