import { KnowledgeBaseService } from './knowledge-base.service';
import { BadRequestException, Controller, Logger } from '@nestjs/common';
import { FilePathDto, webDto, TextDto } from './dto/create.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as fs from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { DataSource } from './models/dataSource.model';
import { InjectModel } from '@nestjs/sequelize';
import { CreateDataSourceDto } from './dto/create-document.dto';
import { Chat, KnowledgeQueryRequest } from './chat/chat';

@Controller()
export class KnowledgeBaseController {
    private readonly logger = new Logger(KnowledgeBaseController.name);

    constructor(
        @InjectQueue('document-queue')
        private readonly documentQueue: Queue,
        private readonly emmbeddingsService: KnowledgeBaseService,
        @InjectModel(DataSource)
        private readonly dataSourceModel: typeof DataSource,
        private readonly chat: Chat
    ) { }

    normalizeNullable(value: any) {
        if (value === 'null' || value === 'undefined' || value === '') {
            return null;
        }
        return value;
    }


    @MessagePattern('knowledgeBase.job.retry')
    async retryJob(@Payload() payload: { jobId: string }) {
        const job = await this.documentQueue.getJob(payload.jobId);

        if (!job) {
            throw new BadRequestException('Job not found');
        }

        if (!(await job.isFailed())) {
            throw new BadRequestException('Job is not failed');
        }

        await job.retry();

        return { message: 'Job retried' };
    }


    @MessagePattern('knowledgeBase.document.fromScannedPdf')
    async documentsFromScannedPdf(
        @Payload()
        payload: {
            files: Express.Multer.File[]; // expect an array
            userId: string;
            title: string;
            projectId: string;
            characterLimit: number;
            dataSourceId?: string;
        }
    ) {
        const { files, userId, title, projectId, characterLimit, dataSourceId } = payload;

        let dataSource;
        // Create a DB entry for tracking
        if (!this.normalizeNullable(dataSourceId)) {
            this.logger.log(`Creating new data source for scanned PDF documents.`);

            dataSource = await this.dataSourceModel.create({
                projectId,
                userId,
                title: title || 'Scanned Pdf Document',
                status: 'pending'
            });

        }

        await this.queueFilesForProcessing(
            files,
            'fromScannedPdf',
            userId,
            dataSource?.id || dataSourceId,
            this.normalizeNullable(characterLimit),
            projectId
        );

        return {
            status: 'queued',
            message: `${files.length} image files queued for processing.`
        };
    }

    @MessagePattern('knowledgeBase.document.fromFile')
    async documentsFromFile(
        @Payload()
        payload: {
            files: { path: string; originalname: string; mimetype: string }[];
            userId: string;
            title: string;
            projectId: string;
            characterLimit: number;
            dataSourceId?: string;
        }
    ) {
        const { files, userId, title, projectId, characterLimit, dataSourceId } = payload;
        let dataSource;
        // Create DataSource
        if (!this.normalizeNullable(dataSourceId)) {
            dataSource = await this.dataSourceModel.create({
                projectId,
                userId,
                title: title || 'Text Document',
                status: 'pending'
            });
        }

        this.logger.log(`Received ${files.length} files for processing. `);
        await this.queueFilesForProcessing(
            files,
            'fromFile',
            userId,
            dataSource?.id || dataSourceId,
            this.normalizeNullable(characterLimit),
            projectId
        );
        return {
            status: 'queued',
            message: `${files.length} files queued for processing.`
        };
    }

    @MessagePattern('knowledgeBase.document.fromWeb')
    async documentsFromWeb(
        @Payload()
        payload: {
            webDto: webDto;
            userId: string;
            projectId: string;
            characterLimit: number;
            type: 'sitemap' | 'web' | 'link';
            dataSourceId?: string;
        }
    ) {
        const { webDto, userId, projectId, characterLimit, type, dataSourceId } = payload;
        const { urls, title } = webDto;
        this.logger.log(`Received ${urls.length} URLs for processing.`, { payload });
        let dataSource;
        // Create DataSource
        if (!this.normalizeNullable(dataSourceId)) {
            dataSource = await this.dataSourceModel.create({
                projectId,
                userId,
                title: title || ' Document',
                status: 'pending'
            });
        }

        for (const url of urls) {
            await this.documentQueue.add(
                'fromWeb',
                {
                    url, dataSourceId: dataSource?.id || dataSourceId, userId,
                    characterLimit: this.normalizeNullable(characterLimit), type,
                    projectId
                },

            );
        }

        return {
            status: 'queued',
            message: `${urls.length} URLs queued for processing.`
        };
    }

    @MessagePattern('knowledgeBase.document.fromText')
    async documentsFromText(
        @Payload()
        payload: {
            textDto: TextDto;
            userId: string;
            projectId: string;
            dataSourceId?: string;
        }
    ) {
        try {
            const { textDto, userId, projectId, dataSourceId } = payload;
            this.logger.log(`Received text for processing: ${textDto.text}`);
            console.log(textDto);

            let dataSource;
            if (!this.normalizeNullable(dataSourceId)) {
                // Create DataSource
                dataSource = await this.dataSourceModel.create({
                    projectId,
                    userId,
                    title: textDto.title || 'Text Document',
                    status: 'pending'
                });
            }

            await this.documentQueue.add(
                'fromText',
                { textDto, userId, dataSourceId: dataSource?.id || dataSourceId, projectId },

            );

            return { status: 'queued', message: 'Text processing queued.' };
        } catch (error) {
            console.log(error);
            throw new RpcException('Invalid credentials.');
        }
    }


    @MessagePattern('knowledgeBase.document.fromImage')
    async documentFromImage(
        @Payload()
        payload: {
            images: { path: string; originalname: string; mimetype: string }[];
            userId: string;
            title: string;
            projectId: string;
            characterLimit: number;
            dataSourceId?: string;
        }
    ) {
        const { images, userId, title, projectId, characterLimit, dataSourceId } = payload;
        this.logger.log(`Received ${images.length} images for processing.`);
        let dataSource;
        if (!this.normalizeNullable(dataSourceId)) {
            dataSource = await this.dataSourceModel.create({
                projectId,
                userId,
                title: title || 'Image Document',
                status: 'pending'
            });
        }

        await this.queueFilesForProcessing(
            images,
            'fromImage',
            userId,
            dataSource?.id || dataSourceId,
            this.normalizeNullable(characterLimit),
            projectId
        );
        return {
            status: 'queued',
            message: `${images.length} image files queued for processing.`
        };
    }

    @MessagePattern('knowledgeBase.document.fromVideo')
    async documentFromVideo(
        @Payload()
        payload: {
            videos: { path: string; originalname: string; mimetype: string }[];
            userId: string;
            title: string;
            projectId: string;
            characterLimit: number;
            dataSourceId?: string;
        }
    ) {
        const { videos, userId, title, projectId, characterLimit, dataSourceId } = payload;
        this.logger.log(`Received ${videos.length} videos for processing.`);

        let dataSource;

        if (!this.normalizeNullable(dataSourceId)) {
            dataSource = await this.dataSourceModel.create({
                projectId,
                userId,
                title: title || 'Video Document',
                status: 'pending'
            });
        }
        await this.queueFilesForProcessing(
            videos,
            'fromVideo',
            userId,
            dataSource?.id || dataSourceId,
            this.normalizeNullable(characterLimit),
            projectId
        );
        return {
            status: 'queued',
            message: `${videos.length} video files queued for processing.`
        };
    }

    @MessagePattern('knowledgeBase.document.fromAudio')
    async documentFromAudio(
        @Payload()
        payload: {
            audio: Express.Multer.File[];
            userId: string;
            title: string;
            projectId: string;
            characterLimit: number;
            dataSourceId?: string;
        }
    ) {
        const { audio, userId, title, projectId, characterLimit, dataSourceId } = payload;

        this.logger.log(`Received ${audio.length} audio files for processing.`);

        let dataSource;
        // Create DataSource
        if (!this.normalizeNullable(dataSourceId)) {
            dataSource = await this.dataSourceModel.create({
                projectId,
                userId,
                title: title || 'Video Document',
                status: 'pending'
            });
        }

        await this.queueFilesForProcessing(
            audio,
            'fromAudio',
            userId,
            dataSource?.id || dataSourceId,
            this.normalizeNullable(characterLimit),
            projectId
        );

        return {
            status: 'queued',
            message: `${audio.length} audio files queued for processing.`
        };
    }

    @MessagePattern('knowledgeBase.query')
    async query(@Payload() payload: { query: string; userId: string, knowledgeBaseIds?: string[] }) {
        const { query, userId, knowledgeBaseIds } = payload;
        this.logger.log(`Received query: ${query}`, payload);
        return this.emmbeddingsService.query(userId, query, knowledgeBaseIds);
    }

    /**
     * creates data source
     */
    @MessagePattern('knoweledgeBase.create.dataSource')
    async createDataSource(
        @Payload()
        paylooad: {
            userId: string;
            projectId: string;
            title: string;
            fileId?: string;
            pageToken?: string;
            lastRevisionId?: string;
        }
    ) {
        return this.emmbeddingsService.createDataSource(paylooad);
    }

    /**
     * updates data source
     */
    @MessagePattern('knowledgeBase.update.datasource')
    async updateDataSourceStatus(
        @Payload() payload: { id: string; status: string }
    ) {
        return this.emmbeddingsService.updateDataSourceStatus(payload);
    }

    @MessagePattern('knowledgeBase.user.documents')
    async getUserDocumets(
        @Payload()
        query: {
            userId: string;
            projectId: string;
        }
    ) {
        return this.emmbeddingsService.getUserDocuments(query);
    }

    @MessagePattern('knowledgeBase.documents.findByPk')
    async getDocumet(
        @Payload()
        query: {
            id: string;
        }
    ) {
        return this.emmbeddingsService.getDocument(query);
    }

    @MessagePattern('knowledgeBase.documents.query')
    async queryDocuments(
        @Payload()
        query: {
            userId: string;
            fileId: string;
            projectId: string;
        }
    ) {
        return this.emmbeddingsService.queryDocuments(query);
    }

    @MessagePattern('knowledgeBase.documentQueue.add')
    async addToQueue(data: any) {
        await this.documentQueue.add(
            data.jobName,
            {
                path: data.path,
                originalname: data.name,
                mimetype: data.mimetype,
                userId: data.userId,
                dataSourceId: data.dataSourceId
            },
            {
                // attempts: 1,
                // backoff: { delay: 2000, type: 'fixed' },
                removeOnComplete: true
            }
        );
    }

    @MessagePattern('knowledgeBase.delete.dataSource')
    async deleteDataSource(
        @Payload() payload: { dataSourceId: string; userId: string, status?: string }
    ) {
        return this.emmbeddingsService.deleteKnowledgeBase(
            payload.userId,
            payload.dataSourceId,
            payload.status
        );
    }

    // context
    @MessagePattern('knowledgeBase.documents.forContext')
    async documentsForContext(
        @Payload() payload: { projectId: string; userId: string }
    ) {
        return this.emmbeddingsService.documentsForContext(
            payload.projectId,
            payload.userId
        );
    }

    // AI Agent powered knowledge base queries with LangChain
    @MessagePattern('knowledgeBase.chat')
    async chatKnowledgeBase(
        @Payload() payload: KnowledgeQueryRequest & { userId: string }
    ) {
        try {
            const { userId, ...queryRequest } = payload;
            // Add userId to the request
            const requestWithUserId = { ...queryRequest, userId };

            this.logger.log(
                `Chat Query from user ${userId}: "${queryRequest.question}"`
            );

            const response = await this.chat.query(requestWithUserId);

            this.logger.log(
                `Chat Query completed. Answer length: ${response.answer} chars`
            );
            return response;
        } catch (error) {
            this.logger.error('Error in chat knowledge query:', error);
            throw new RpcException(
                `Failed to process chat query: ${error.message}`
            );
        }
    }

     @MessagePattern('knowledgeBase.chat.document')
    async chatKnowledgeBaseDocument(
        @Payload() payload: {query: string} 
    ) {
        try {
            const response = await this.chat.queryTwo(payload.query);

            this.logger.log(
                `Chat Query completed. Answer length: ${response.answer.length} chars`
            );
            return response;
        } catch (error) {
            this.logger.error('Error in chat knowledge query:', error);
            throw new RpcException(
                `Failed to process chat query: ${error.message}`
            );
        }
    }

    // Product Embedding Endpoints
    @MessagePattern('knowledgeBase.embed-product')
    async embedProduct(
        @Payload()
        payload: {
            productData: any;
            userId: string;
            projectId: string;
            operation: string;
        }
    ) {
        try {
            const { productData, userId, projectId } = payload;
            this.logger.log(
                `Embedding product: ${productData.name} (ID: ${productData.id})`
            );

            await this.documentQueue.add(
                'fromProduct',
                { productData, userId, projectId },
                {
                    attempts: 3,
                    backoff: { delay: 2000, type: 'fixed' }
                }
            );

            return {
                status: 'queued',
                message: 'Product embedding queued successfully'
            };
        } catch (error) {
            this.logger.error('Error queuing product embedding:', error);
            throw new RpcException(
                `Failed to queue product embedding: ${error.message}`
            );
        }
    }

    @MessagePattern('knowledgeBase.embed-product.re-embed')
    async reEmbedProduct(
        @Payload()
        payload: {
            productData: any;
            userId: string;
            projectId: string;
            operation: string;
        }
    ) {
        try {
            const { productData, userId, projectId } = payload;
            this.logger.log(
                `Re-embedding product: ${productData.name} (ID: ${productData.id})`
            );

            await this.documentQueue.add(
                'reEmbedProduct',
                { productData, userId, projectId },
                {
                    attempts: 3,
                    backoff: { delay: 2000, type: 'fixed' }
                }
            );

            return {
                status: 'queued',
                message: 'Product re-embedding queued successfully'
            };
        } catch (error) {
            this.logger.error('Error queuing product re-embedding:', error);
            throw new RpcException(
                `Failed to queue product re-embedding: ${error.message}`
            );
        }
    }

    @MessagePattern('knowledgeBase.embed-products.batch')
    async embedProductsBatch(
        @Payload()
        payload: {
            products: any[];
            userId: string;
            projectId: string;
        }
    ) {
        try {
            const { products, userId, projectId } = payload;
            this.logger.log(`Batch embedding ${products.length} products`);

            await this.documentQueue.add(
                'fromProductBatch',
                { products, userId, projectId },
                {
                    attempts: 3,
                    backoff: { delay: 5000, type: 'fixed' }
                }
            );

            return {
                status: 'queued',
                message: `Batch embedding of ${products.length} products queued successfully`
            };
        } catch (error) {
            this.logger.error('Error queuing batch product embedding:', error);
            throw new RpcException(
                `Failed to queue batch product embedding: ${error.message}`
            );
        }
    }

    @MessagePattern('knowledgeBase.delete.all.myEmbeddings')
    async deleteAllMyEmbeddings(@Payload() payload: { userId: string }) {
        try {
            const { userId } = payload;
            this.logger.log(`Deleting all embeddings for user: ${userId}`);

            await this.emmbeddingsService.deleteAllmyEmbeding(userId);

            return { status: 'completed', message: 'All embeddings deleted successfully' };
        } catch (error) {
            this.logger.error('Error deleting all embeddings:', error);
            throw new RpcException(
                `Failed to delete all embeddings: ${error.message}`
            );
        }
    }

    @MessagePattern('knowledgeBase.remove-product-embedding')
    async removeProductEmbedding(@Payload() payload: { productId: string, userId: string }) {
        try {
            const { productId, userId } = payload;
            this.logger.log(`Removing embeddings for product: ${productId}`);

            const result =
                await this.emmbeddingsService.removeProductEmbeddings(
                    productId,
                    userId
                );

            return { status: 'completed', message: result };
        } catch (error) {
            this.logger.error('Error removing product embedding:', error);
            throw new RpcException(
                `Failed to remove product embedding: ${error.message}`
            );
        }
    }

    private async queueFilesForProcessing(
        files: { path: string; originalname: string; mimetype: string }[],
        jobName: string,
        userId: string,
        dataSourceId: string,
        characterLimit: number, projectId: string
    ): Promise<void> {
        for (const file of files) {
            console.log(
                `Queuing file ${file.originalname} for job "${jobName}" at path ${file.path}`
            );

            await this.documentQueue.add(
                jobName,
                {
                    path: file.path,
                    originalname: file.originalname,
                    mimetype: file.mimetype,
                    userId,
                    dataSourceId,
                    characterLimit,
                    projectId
                },
                {

                    removeOnComplete: true
                }
            );
        }
    }

    private async queueScannedPdfForProcessing(
        images: { path: string; name: string }[],
        jobName: string,
        userId: string,
        dataSourceId: string
    ): Promise<void> {
        const serviceFolder = path.join(
            process.cwd(),
            'uploads/scannedPdf/images'
        );
        await fs.mkdir(serviceFolder, { recursive: true });

        for (const img of images) {
            const ext = path.extname(img.name) || '.bin';
            const tempPath = path.join(serviceFolder, `${uuidv4()}${ext}`);

            console.log(
                `Queuing scanned image ${img.name} for job "${jobName}" at path ${tempPath}`
            );
            await fs.copyFile(img.path, tempPath);

            await this.documentQueue.add(
                jobName,
                {
                    path: tempPath,
                    originalname: img.name,
                    mimetype: 'image/png', // or 'image/jpeg' depending on how pdf2image was configured
                    userId,
                    dataSourceId
                },
                {
                    // attempts: 1,
                    // backoff: { delay: 2000, type: 'fixed' },
                    removeOnComplete: true
                }
            );
        }
    }
}
