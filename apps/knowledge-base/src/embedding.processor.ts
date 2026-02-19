import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { KnowledgeBaseService } from './knowledge-base.service';
import { RedisJobPublisher } from './redis.publisher';
import { OllamaService } from './services/ollamaService';

@Processor('document-queue', {
    concurrency: 3
})
@Injectable()
export class DocumentProcessor extends WorkerHost {
    private readonly logger = new Logger(DocumentProcessor.name);
    private dataSourceJobs = new Map<string, Set<string>>();
    private dataSourceProgress = new Map<string, Map<string, number>>();
    private updateTimers = new Map<string, NodeJS.Timeout>();

    constructor(
        private readonly publisher: RedisJobPublisher,
        private readonly ollamaservice: OllamaService,
        private readonly emmbeddingsService: KnowledgeBaseService
    ) {
        super();
    }

    private readonly jobHandlers: Record<string, (data: any, jobId: string) => Promise<any>> =
        {
            fromFile: (data, jobId) => {
                this.logger.log(`Processing file job: ${data.originalname}`);
                return this.emmbeddingsService.documentsFromFile(
                    data.path,
                    data.dataSourceId,
                    data.userId,
                    data.characterLimit,
                    jobId,
                    data.projectId
                );
            },
            fromScannedPdf: (data, jobId) => {
                this.logger.log(
                    `Processing scanned PDF job: ${data.originalname}`
                );
                return this.emmbeddingsService.documentFromScannedPdf(
                    data.path,
                    data.dataSourceId,
                    data.userId,
                    data.characterLimit,
                    jobId,
                    data.projectId
                );
            },
            fromWeb: (data, jobId) => {
                this.logger.log(
                    `Processing web job for URL: ${data.url}, ${data}, Jobid: ${jobId}`
                );
                return this.emmbeddingsService.documentsFromWeb(
                    data.url,
                    data.dataSourceId,
                    data.userId,
                    data.characterLimit,
                    data.type,
                    jobId,
                    data.projectId
                );
            },
            fromText: (data, jobId) => {
                this.logger.log(
                    `Processing text job: ${JSON.stringify(data.textDto)}`
                );
                return this.emmbeddingsService.documentsFromText(
                    data.textDto,
                    data.userId,
                    data.dataSourceId,
                    jobId,
                    data.projectId
                );
            },
            fromImage: (data, jobId) => {
                this.logger.log(`Processing image job: ${data.path}`);
                return this.emmbeddingsService.documentFromImage(
                    data.path,
                    data.dataSourceId,
                    data.userId,
                    data.characterLimit,
                    jobId,
                    data.projectId
                );
            },
            fromVideo: (data, jobId) => {
                this.logger.log(`Processing video job: ${data.path}`);
                return this.emmbeddingsService.documentFromVideo(
                    data.path,
                    data.dataSourceId,
                    data.userId,
                    data.characterLimit,
                    jobId,
                    data.projectId
                );
            },
            fromAudio: (data, jobId) => {
                this.logger.log(`Processing audio job: ${data.path}`);
                return this.emmbeddingsService.documentFromAudio(
                    data.path,
                    data.dataSourceId,
                    data.userId,
                    data.characterLimit,
                    jobId,
                    data.projectId
                );
            },
            fromProduct: (data) => {
                this.logger.log(
                    `Processing product embedding job: ${data.productData.name} (ID: ${data.productData.id})`
                );
                return this.emmbeddingsService.embedProduct(
                    data.productData,
                    data.userId,
                    data.projectId
                );
            },
            fromProductBatch: (data) => {
                this.logger.log(
                    `Processing batch product embedding job: ${data.products.length} products`
                );
                return this.emmbeddingsService.embedProducts(
                    data.products,
                    data.userId,
                    data.projectId
                );
            },
            reEmbedProduct: (data) => {
                this.logger.log(
                    `Processing product re-embedding job: ${data.productData.name} (ID: ${data.productData.id})`
                );
                return this.emmbeddingsService.reEmbedProduct(
                    data.productData,
                    data.userId,
                    data.projectId
                );
            },
            install: (data) => {
                this.logger.log(`Installing Ollama model ${data.name}`);
                return this.ollamaservice.installModel(data.name);
            },
            uninstall: (data) => {
                this.logger.log(`removing Ollama model ${data.name}`);
                return this.ollamaservice.uninstallModel(data.name);
            }
        };

    private readonly jobDisplayNames: Record<string, string> = {
        fromFile: 'Uploading File',
        fromScannedPdf: 'Processing Scanned PDF',
        fromWeb: 'Fetching Web Content',
        fromText: 'Indexing Text Content',
        fromImage: 'Processing Image',
        fromVideo: 'Processing Video',
        fromAudio: 'Processing Audio',
        fromProduct: 'Embedding Product',
        fromProductBatch: 'Embedding Products Batch',
        reEmbedProduct: 'Re-Embedding Product'
    };

    private getJobName(job: Job<any>): string {
        return (
            job.data?.originalname ||
            this.jobDisplayNames[job.name] ||
            job.data.name ||
            'Uploading...'
        );
    }

    private trackDataSourceJob(dataSourceId: string, jobId: string) {
        if (!dataSourceId) return;

        if (!this.dataSourceJobs.has(dataSourceId)) {
            this.dataSourceJobs.set(dataSourceId, new Set());
            this.dataSourceProgress.set(dataSourceId, new Map());
        }

        this.dataSourceJobs.get(dataSourceId)!.add(jobId);
        this.dataSourceProgress.get(dataSourceId)!.set(jobId, 0);
    }

    private async sendAggregatedUpdate(
        userId: string,
        dataSourceId: string,
        jobId: string,
        status: string,
        jobName: string,
        progress?: number,
        message?: string
    ) {
        if (!dataSourceId) {
            // No dataSourceId, send individual update
            await this.publisher.sendUpdate(userId, jobId, status, jobName, progress, message);
            return;
        }

        // Update this job's progress
        if (progress !== undefined) {
            this.dataSourceProgress.get(dataSourceId)?.set(jobId, progress);
        }

        // Calculate aggregate progress
        const progressMap = this.dataSourceProgress.get(dataSourceId);
        if (progressMap) {
            const values = Array.from(progressMap.values());
            const avgProgress = values.reduce((a, b) => a + b, 0) / values.length;
            const completedJobs = values.filter(p => p === 100).length;
            const totalJobs = values.length;

            // Clear existing timer
            const timerKey = `${dataSourceId}`;
            if (this.updateTimers.has(timerKey)) {
                clearTimeout(this.updateTimers.get(timerKey)!);
            }

            // Debounce the update
            const timer = setTimeout(async () => {
                await this.publisher.sendUpdate(
                    userId,
                    dataSourceId, // Use dataSourceId as the job identifier
                    status,
                    `Processing ${completedJobs}/${totalJobs} documents`,
                    Math.round(avgProgress),
                    `${completedJobs} of ${totalJobs} completed`
                );
                this.updateTimers.delete(timerKey);
            }, 300);

            this.updateTimers.set(timerKey, timer);
        }
    }

    private cleanupDataSourceTracking(dataSourceId: string, jobId: string) {
        if (!dataSourceId) return;

        this.dataSourceProgress.get(dataSourceId)?.delete(jobId);
        this.dataSourceJobs.get(dataSourceId)?.delete(jobId);

        // Clean up if no more jobs
        if (this.dataSourceJobs.get(dataSourceId)?.size === 0) {
            this.dataSourceJobs.delete(dataSourceId);
            this.dataSourceProgress.delete(dataSourceId);
        }
    }

    async process(job: Job<any>) {
        const handler = this.jobHandlers[job.name];
        if (!handler) throw new Error(`Unknown job type: ${job.name}`);

        const dataSourceId = job.data?.dataSourceId;
        if (dataSourceId) {
            this.trackDataSourceJob(dataSourceId, job.id!);
        }

        const status = job.name === 'install' ? 'installing'
            : job.name === 'uninstall' ? 'uninstalling'
                : 'running';

        try {
            await this.sendAggregatedUpdate(
                job.data.userId,
                dataSourceId,
                job.id!,
                status,
                this.getJobName(job),
                0,
                'Processing started...'
            );

            return await handler(job.data, job.id!);
        } catch (err) {
            this.logger.error(`Error processing job ${job.id}: ${err.message}`);
            await this.sendAggregatedUpdate(
                job.data.userId,
                dataSourceId,
                job.id!,
                'failed',
                this.getJobName(job),
                undefined,
                err.message
            );
            throw err;
        }
    }

    @OnWorkerEvent('completed')
    async onCompleted(job: Job<any>) {
        const userId = job.data?.userId ?? 'unknown';
        const dataSourceId = job.data?.dataSourceId;

        await this.sendAggregatedUpdate(
            userId,
            dataSourceId,
            job.id!,
            'completed',
            this.getJobName(job),
            100,
            'Job completed successfully ✅'
        );

        if (dataSourceId) {
            this.cleanupDataSourceTracking(dataSourceId, job.id!);
        }
    }

    @OnWorkerEvent('progress')
    async onProgress(job: Job, progress: number) {
        const status = job.name === 'install' ? 'installing'
            : job.name === 'uninstall' ? 'uninstalling'
                : 'running';

        const userId = job.data?.userId ?? 'unknown';
        const dataSourceId = job.data?.dataSourceId;

        await this.sendAggregatedUpdate(
            userId,
            dataSourceId,
            job.id!,
            status,
            this.getJobName(job),
            progress,
            `Processing ${progress}%`
        );
    }

    @OnWorkerEvent('failed')
    async onFailed(job: Job<any>, err: Error) {
        const userId = job.data?.userId ?? 'unknown';
        const dataSourceId = job.data?.dataSourceId;

        if (dataSourceId) {
            await this.emmbeddingsService.markDataSourceFailed(
                dataSourceId,
                err.message
            );
            this.cleanupDataSourceTracking(dataSourceId, job.id!);
        }

        await this.sendAggregatedUpdate(
            userId,
            dataSourceId,
            job.id!,
            'failed',
            this.getJobName(job),
            undefined,
            err.message
        );
    }
}

