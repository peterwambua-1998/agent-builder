// gateway.controller.ts
import {
    Controller,
    Post,
    UploadedFiles,
    UseInterceptors,
    Body,
    Get,
    Query,
    Inject,
    UseGuards,
    BadRequestException,
    HttpException,
    HttpStatus,
    Param,
    Req,
    Res,
    Put,
    Delete
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FilesInterceptor } from '@nestjs/platform-express';
import { firstValueFrom, Observable } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { DriveAuthGuard } from './guards/drive-auth.guard';
import { UserId } from './decorators/user.decorator';
import * as puppeteer from 'puppeteer';
import { title } from 'process';
import * as fs from 'fs/promises';
import * as path from 'path';
import { diskStorage } from 'multer';
import { Public } from './decorators/user.decorator';

@Controller('knowledgeBase')
@UseGuards(JwtAuthGuard)
export class KnowledgeBaseGatewayController {
    constructor(
        @Inject('KNOWLEDGE_BASE_SERVICE')
        private readonly client: ClientProxy
    ) { }

    @Get('/documents/context/:projectId')
    async documentsForContext(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.client.send('knowledgeBase.documents.forContext', {
                projectId,
                userId
            })
        );
    }

    @Post('new-document/agent')
    async queryNewDocument(
        @Body() body: { query: string },
    ) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.chat.document', {
                query: body.query
            })
        );
        return result;
    }

    @Post('text/:projectId')
    async sendText(
        @Body() body: { title: string; content: string, dataSourceId?: string },
        @Param('projectId') projectId: string,
        @UserId() userId: string

    ) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.document.fromText', {
                textDto: {
                    title: body.title,
                    text: body.content
                },
                userId,
                projectId,
                dataSourceId: body.dataSourceId
            })
        );
        return result;
    }

    @Post('extract-link-tags')
    async extractLinkTags(@Body() body: { url: string }) {
        try {
            const { url } = body;
            if (!url) {
                throw new BadRequestException('URL is required');
            }

            // Validate URL format
            let parsedUrl: URL;
            try {
                parsedUrl = new URL(url);
            } catch (err) {
                throw new BadRequestException('Invalid URL format');
            }

            // Launch browser and navigate to URL
            const browser = await puppeteer.launch({
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox'],
                timeout: 30000,
                waitForInitialPage: true
            });

            const page = await browser.newPage();

            // Set user agent
            await page.setUserAgent(
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            );

            // Navigate to URL and wait for network to be idle (JavaScript execution complete)
            await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

            // Use page.waitFor() instead of waitForTimeout for older versions of Puppeteer
            // or use setTimeout with a promise for universal compatibility
            await new Promise((resolve) => setTimeout(resolve, 2000));

            // Get the final URL after any client-side redirects
            const finalUrl = page.url();

            // Extract all links
            const links = await page.evaluate((targetHostname) => {
                const fileExtensions = [
                    '.pdf',
                    '.zip',
                    '.doc',
                    '.docx',
                    '.xls',
                    '.xlsx',
                    '.ppt',
                    '.pptx',
                    '.txt',
                    '.csv',
                    '.jpg',
                    '.jpeg',
                    '.png',
                    '.gif',
                    '.mp3',
                    '.mp4',
                    '.avi',
                    '.mov',
                    '.rar',
                    '.tar',
                    '.gz',
                    '.7z',
                    '.exe',
                    '.msi',
                    '.apk',
                    '.dmg',
                    '.iso',
                    '.svg',
                    '.webp'
                ];

                const uniqueLinks = new Set<string>();

                document.querySelectorAll('a[href]').forEach((anchor) => {
                    const href = (anchor as HTMLAnchorElement).href;

                    if (
                        href &&
                        !href.startsWith('javascript:') &&
                        href !== '#'
                    ) {
                        try {
                            const urlObject = new URL(href);

                            const hasFileExtension = fileExtensions.some(
                                (ext) =>
                                    urlObject.pathname
                                        .toLowerCase()
                                        .endsWith(ext)
                            );

                            if (
                                urlObject.protocol === 'https:' &&
                                urlObject.hostname === targetHostname &&
                                !hasFileExtension
                            ) {
                                uniqueLinks.add(href);
                            }
                        } catch (err) {
                            // Skip invalid URLs
                        }
                    }
                });

                return Array.from(uniqueLinks);
            }, parsedUrl.hostname);

            // Close the browser
            await browser.close();

            // Add metadata to links
            const processedLinks = links.map((link) => ({
                url: link,
                domain: new URL(link).hostname,
                isExternal: !link.includes(parsedUrl.hostname)
            }));

            return {
                sourceUrl: url,
                finalUrl: finalUrl,
                totalLinks: processedLinks.length,
                links: processedLinks
            };
        } catch (error) {
            console.log(error);
            if (error instanceof BadRequestException) {
                throw error;
            }
            throw new HttpException(
                { msg: 'error occurred!', error: error.message },
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Post('web/:projectId')
    async sendUrls(
        @Body()
        body: {
            title: string; urls: string[]; characterLimit?: number,
            type: 'sitemap' | 'web' | 'link', dataSourceId?: string
        },
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        console.log({ characterLimit: body.characterLimit }, 'controller', { body });
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.document.fromWeb', {
                webDto: { title: body.title, urls: body.urls },
                userId,
                projectId,
                characterLimit: body.characterLimit,
                type: body.type,
                dataSourceId: body.dataSourceId
            })
        );
        return result;
    }

    @Post('documents/:projectId')
    @UseInterceptors(
        FilesInterceptor('files', 10, {
            storage: diskStorage({
                destination: './uploads', // folder where files will be saved
                filename: (req, file, cb) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const safeOriginalName = file.originalname.replace(/\s+/g, '_'); // replace spaces with underscores
                    cb(null, uniqueSuffix + '-' + safeOriginalName);
                }
            }),

            fileFilter: (req, file, callback) => {
                const allowedTypes = [
                    'application/pdf',
                    'text/plain',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'text/csv'
                ];

                if (allowedTypes.includes(file.mimetype)) {
                    callback(null, true);
                } else {
                    callback(
                        new BadRequestException(
                            `File type ${file.mimetype} is not allowed. Allowed types: ${allowedTypes.join(', ')}`
                        ),
                        false
                    );
                }
            }
        })
    )
    async sendFiles(
        @Body() body: { title: string; characterLimit?: number, dataSourceId?: string },
        @UploadedFiles() files: Express.Multer.File[],
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        // Map files to only include the info you need
        const fileData = files.map((file) => ({
            path: file.path,
            originalname: file.originalname,
            mimetype: file.mimetype
        }))

        console.log(body.title, projectId, 'Uploaded file paths:', fileData);

        // Send mapped files to microservice
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.document.fromFile', {
                title: body.title,
                files: fileData,
                userId,
                projectId,
                characterLimit: body.characterLimit,
                dataSourceId: body.dataSourceId
            })
        );

        return result;
    }

    @Post('images/:projectId')
    @UseInterceptors(
        FilesInterceptor('images', 10, {
            // max 10 files
            storage: diskStorage({
                destination: path.join(process.cwd(), 'uploads'),
                filename: (req, file, cb) => {
                    cb(null, `${Date.now()}-${file.originalname}`);
                }
            })
        })
    )
    async sendImages(
        @Body() body: { title: string; characterLimit: number, dataSourceId?: string },
        @UploadedFiles() images: Express.Multer.File[],
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        if (!images || images.length === 0) {
            throw new BadRequestException('No images uploaded');
        }

        const imageData = images.map((file) => ({
            path: file.path,
            originalname: file.originalname,
            mimetype: file.mimetype
        }));

        return firstValueFrom(
            this.client.send('knowledgeBase.document.fromImage', {
                title: body.title,
                images: imageData,
                userId,
                projectId,
                characterLimit: body.characterLimit,
                dataSourceId: body.dataSourceId
            })
        );
    }

    @Post('audio/:projectId')
    @UseInterceptors(
        FilesInterceptor('audio', 10, {
            storage: diskStorage({
                destination: path.join(process.cwd(), 'uploads'),
                filename: (req, file, cb) => {
                    cb(null, `${Date.now()}-${file.originalname}`);
                }
            })
        })
    )
    async sendAudio(
        @Body() body: { title: string; characterLimit?: number, dataSourceId?: string },
        @UploadedFiles() audio: Express.Multer.File[],
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        if (!audio || audio.length === 0) {
            throw new BadRequestException('No audio uploaded');
        }

        const audioData = audio.map((file) => ({
            path: file.path,
            originalname: file.originalname,
            mimetype: file.mimetype
        }));

        return firstValueFrom(
            this.client.send('knowledgeBase.document.fromAudio', {
                title: body.title,
                audio: audioData,
                userId,
                projectId,
                characterLimit: body.characterLimit,
                dataSourceId: body.dataSourceId
            })
        );
    }

    @Post('videos/:projectId')
    @UseInterceptors(
        FilesInterceptor('videos', 10, {
            storage: diskStorage({
                destination: path.join(process.cwd(), 'uploads'),
                filename: (req, file, cb) => {
                    cb(null, `${Date.now()}-${file.originalname}`);
                }
            })
        })
    )
    async sendVideos(
        @Body() body: { title: string; characterLimit: number, dataSourceId?: string },
        @UploadedFiles() videos: Express.Multer.File[],
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        if (!videos || videos.length === 0) {
            throw new BadRequestException('No videos uploaded');
        }

        const videoData = videos.map((file) => ({
            path: file.path,
            originalname: file.originalname,
            mimetype: file.mimetype
        }));

        return firstValueFrom(
            this.client.send('knowledgeBase.document.fromVideo', {
                title: body.title,
                videos: videoData,
                userId,
                projectId,
                characterLimit: body.characterLimit,
                dataSourceId: body.dataSourceId
            })
        );
    }

    @Delete('remove/:dataSourceId')
    async deleteDataSource(
        @Param('dataSourceId') dataSourceId: string,
        @UserId() userId: string,
        @Query('status') status: string
    ) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.delete.dataSource', {
                dataSourceId,
                userId,
                status
            })
        );
        return result;
    }

    @Get('retry/:jobId')
    async retryJob(@Param('jobId') jobId: string) {
        return firstValueFrom(
            this.client.send('knowledgeBase.job.retry', { jobId })
        );
    }

    @Get('query')
    async sendQuery(
        @Query('q') q: string,
        @UserId() userId: string,
        @Query('knowledgeBaseIds') knowledgeBaseIds?: string[] // optional array
    ) {
        // Normalize knowledgeBaseIds in case only one is sent as string
        const normalizedKBIds = Array.isArray(knowledgeBaseIds)
            ? knowledgeBaseIds
            : knowledgeBaseIds
                ? [knowledgeBaseIds]
                : undefined;

        const result = await firstValueFrom(
            this.client.send('knowledgeBase.query', {
                query: q,
                userId: userId || 'SYSTEM', // default to SYSTEM if undefined
                knowledgeBaseIds: normalizedKBIds,
            })
        );

        return result;
    }


    @Post('ask')
    async askKnowledgeBase(
        @Body()
        body: {
            question: string;
            projectId: string;
            selectedKnowledgeBases: string[];
            includeCatalog: boolean;
            sessionId: string;
        },
        @UserId() userId: string
    ) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.chat', {
                question: body.question,
                projectId: body.projectId,
                selectedKnowledgeBases: body.selectedKnowledgeBases,
                includeCatalog: body.includeCatalog,
                userId,
                sessionId: body.sessionId
            })
        );
        return result;
    }

    @Post('chat')
    async chatKnowledgeBase(
        @Body()
        body: {
            question: string;
            projectId: string;
            userId: string;
            selectedKnowledgeBases: string[];
            includeCatalog: boolean;
            sessionId: string;
            instructions: string;
            selectedModel: string;
        },
        @UserId() userId: string
    ) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.chat', {
                question: body.question,
                projectId: body.projectId,
                selectedKnowledgeBases: body.selectedKnowledgeBases,
                includeCatalog: body.includeCatalog,
                userId,
                sessionId: body.sessionId,
                instructions: body.instructions,
                selectedModel: body.selectedModel
            })
        );
        return result;
    }

    @Get('query-documents')
    async gueryKnowledgeDocuments(
        @Query('q') q: string,
        @UserId() userId: string
    ) {
        return this.client.send('knowledgeBase.documents.query', {
            query: q,
            userId
        });
    }

    // Google Drive Integration Routes
    @Get('drive/authorize/:projectId')
    async authorizeDrive(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const result = await firstValueFrom(
            this.client.send('drive.authorize', {
                projectId,
                userId
            })
        );
        return result;
    }

    @Get('drive/status/:projectId')
    async getDriveStatus(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const result = await firstValueFrom(
            this.client.send('drive.status', {
                projectId,
                userId
            })
        );
        return result;
    }

    @Post('drive/revoke/:projectId')
    async revokeDriveAccess(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const result = await firstValueFrom(
            this.client.send('drive.revoke', {
                projectId,
                userId
            })
        );
        return result;
    }

    @Get('drive/files/:projectId')
    @UseGuards(DriveAuthGuard)
    async listDriveFiles(
        @Param('projectId') projectId: string,
        @UserId() userId: string,
        @Req() req: any
    ) {
        const result = await firstValueFrom(
            this.client.send('drive.files.list', {
                projectId,
                userId,
                tokens: req.tokens
            })
        );
        return result;
    }

    @Post('drive/download/:projectId/:fileId')
    @UseGuards(DriveAuthGuard)
    async downloadDriveFile(
        @Param('projectId') projectId: string,
        @Param('fileId') fileId: string,
        @UserId() userId: string,
        @Req() req: any
    ) {
        const result = await firstValueFrom(
            this.client.send('drive.file.download', {
                projectId,
                fileId,
                userId,
                tokens: req.tokens
            })
        );
        return result;
    }

    @Post('drive/webhook/:projectId')
    async handleDriveWebhook(
        @Param('projectId') projectId: string,
        @Req() req: any,
        @Res() res: any
    ) {
        res.status(200).send('OK');

        // Forward webhook to knowledge base service
        await firstValueFrom(
            this.client.send('drive.webhook', {
                projectId,
                headers: req.headers,
                body: req.body
            })
        );
    }

    // Data source management routes
    @Post('datasource')
    async createDataSource(
        @Body()
        body: {
            projectId: string;
            title: string;
            fileId?: string;
            pageToken?: string;
            lastRevisionId?: string;
        },
        @UserId() userId: string
    ) {
        const result = await firstValueFrom(
            this.client.send('knoweledgeBase.create.dataSource', {
                ...body,
                userId
            })
        );
        return result;
    }

    @Post('loadScannedPdf/:projectId')
    @UseInterceptors(FilesInterceptor('file'))
    async loadScannedPdf(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @UploadedFiles() files: Express.Multer.File[]
    ) {
        return await firstValueFrom(
            this.client.send('knowledgeBase.document.fromScannedPdf', {
                userId,
                projectId,
                files
            })
        );
    }

    @Get('datasources/:projectId')
    async getUserDataSources(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.user.documents', {
                userId,
                projectId
            })
        );
        return result;
    }

    @Get('datasource/:id')
    async getDataSource(@Param('id') id: string) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.documents.findByPk', {
                id
            })
        );
        return result;
    }

    @Post('datasource/:id/status')
    async updateDataSourceStatus(
        @Param('id') id: string,
        @Body() body: { status: string }
    ) {
        const result = await firstValueFrom(
            this.client.send('knowledgeBase.update.datasource', {
                id,
                status: body.status
            })
        );
        return result;
    }

    /**
     * HTTP endpoint to get Ollama models.
     * Example: GET /ollama/get-ollama-models?filter=embed
     */
    @Public()
    @Get('get-embed-models')
    async getAllEmbeddingModels(
        @Query('filter') filter: 'local' | 'non-local'
    ) {
        const result = await firstValueFrom(
            this.client.send('get_embed_models', { filter })
        );
        return result;
    }

    //set__embed_model
    @Public()
    @Post('set-embed-model')
    async setEmbedModel(
        @Body()
        body: {
            name: string;
            provider: string;
            modelId?: string;
            providerId?: string;
        }
    ) {
        const { name, provider, modelId, providerId } = body;
        const result = await firstValueFrom(
            this.client.send('set_embed_model', {
                name,
                provider,
                modelId,
                providerId
            })
        );
        return result;
    }

    //get_current_embed_model
    @Public()
    @Get('get-current-embed-model')
    async getCurrentModels() {
        const result = await firstValueFrom(
            this.client.send('get_current_embed_model', {})
        );
        return result;
    }

    //findAllEmbedModelsByProviderId
    @Public()
    @Get('embedModel-by-providerId')
    async getAllModelsByProviderID(@Query('providerId') providerId: string) {
        return await firstValueFrom(
            this.client.send('findAllEmbedModelsByProviderId', { providerId })
        );
    }

    /** -------------------------------
     * Get all providers
     * ------------------------------- */
    @Public()
    @Get('get-non-local-embedProvider')
    async getAllProviders() {
        return await firstValueFrom(this.client.send('get_all_providers', {}));
    }

    /** -------------------------------
     * Get a provider by ID
     * ------------------------------- */
    @Public()
    @Get('embedProviderById/:id')
    async getProviderById(@Param('id') providerId: string) {
        return await firstValueFrom(
            this.client.send('get_provider_by_id', { providerId })
        );
    }

    /** -------------------------------
     * Update a provider by ID
     * ------------------------------- */
    @Public()
    @Put('embedProvider/:id')
    async updateProvider(
        @Param('id') providerId: string,
        @Body()
        dto: {
            name?: string;
            required?: string[];
            documentation_url?: string;
            description?: string;
            status: boolean;
        }
    ) {
        return await firstValueFrom(
            this.client.send('update_provider', { providerId, dto })
        );
    }

    /** -------------------------------
     * Delete a provider by ID
     * ------------------------------- */
    @Public()
    @Delete('embedProvider/:id')
    async deleteProvider(@Param('id') providerId: string) {
        return await firstValueFrom(
            this.client.send('delete_provider', { providerId })
        );
    }

    @Public()
    @Post('embedProvider/create')
    async createProvider(
        @Body()
        body: {
            name: string;
            apiKey?: string | null;
            documentation_url?: string;
            description?: string;
        }
    ) {
        return await firstValueFrom(this.client.send('create_provider', body));
    }

    /** -------------------------------
     * Create a new external model
     * ------------------------------- */
    @Public()
    @Post('embedModel')
    async createModel(
        @Body()
        body: {
            name: string;
            providerId: string; // updated to match your model
            isActive?: boolean;
        }
    ) {
        // Send to microservice
        return await firstValueFrom(
            this.client.send('create_embed_model', body)
        );
    }

    /** -------------------------------
     * Get a model by ID
     * ------------------------------- */
    @Public()
    @Get('embedModel/:id')
    async getModelById(@Param('id') modelId: number) {
        return await firstValueFrom(
            this.client.send('get_embed_model_by_id', modelId)
        );
    }

    /** -------------------------------
     * Update a model by ID
     * ------------------------------- */
    @Public()
    @Put('embedModel/:id')
    async updateModel(
        @Param('id') modelId: number,
        @Body()
        data: Partial<{
            name: string;
            provider: string;
            apiKey: string;
            isActive: boolean;
        }>
    ) {
        return await firstValueFrom(
            this.client.send('update_embed_model', { modelId, data })
        );
    }

    /** -------------------------------
     * Delete a model by ID
     * ------------------------------- */
    @Public()
    @Delete('embedModel/:id')
    async deleteModel(@Param('id') modelId: number) {
        return await firstValueFrom(
            this.client.send('delete_embed_model', modelId)
        );
    }

    @Public()
    @Post('install/ollama')
    async installModel(@Body() body: { modelName: string }) {
        const userId = '84d10ad1-09d1-43dc-b865-c5a39c37fc23';

        return await firstValueFrom(
            this.client.send('ollama_install_model', {
                modelName: body.modelName,
                userId
            })
        );
    }

    /** -----------------------------------
     * Uninstall a model
     * ----------------------------------- */
    @Public()
    @Delete('uninstall/ollama')
    async uninstallModel(
        @UserId() userId: string,
        @Body() body: { modelName: string }
    ) {
        return await firstValueFrom(
            this.client.send('ollama_uninstall_model', {
                modelName: body.modelName,
                userId
            })
        );
    }

    /** -----------------------------------
     * List installed models with optional filter
     * ----------------------------------- */
    @Public()
    @Get('list/ollama')
    async listModels(@Query('filter') filter?: 'embed' | 'non-embed') {
        return await firstValueFrom(
            this.client.send('ollama_list_models', { filter })
        );
    }

    @Public()
    @Get('test-model')
    async test() {
        return await firstValueFrom(this.client.send('test-model', {}));
    }
}
