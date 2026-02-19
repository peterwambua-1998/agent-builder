import {
    Injectable,
    Logger,
    BadRequestException,
    Inject
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Mention } from '../models/mentions.model';
import { firstValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class YouTubeMentionsService {
    private readonly logger = new Logger(YouTubeMentionsService.name);

    constructor(
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationClient: ClientProxy,

        @InjectModel(Mention)
        private readonly mentionModel: typeof Mention
    ) {}

    async createMention(data: {
        userId: string;
        userEmail: string;
        videoId: string;
        commentId: string;
        text: string;
        metadata?: any;
    }) {
        this.logger.log(
            `📌 Creating mention for user: ${data.userEmail} | video: ${data.videoId}`
        );

        if (!data.commentId) {
            this.logger.warn(
                `⚠️ Missing commentId for user: ${data.userEmail}`
            );
            throw new BadRequestException('Comment ID is required');
        }

        try {
            // ✅ Fetch LLM config
            this.logger.log(`🔍 Fetching LLM Model for userId: ${data.userId}`);
            const { model, systemInstruction } = await firstValueFrom(
                this.integrationClient.send('get.llmModel.byUserId', {
                    userId: data.userId
                })
            );

            // ✅ Run sentiment classification
            /*    this.logger.log(`🧠 Running sentiment analysis for comment ID: ${data.commentId}`);
                const llmResponse = await model.invoke([
                    ['system', systemInstruction ?? 'Analyze comment sentiment.'],
                    ['human', `Text: "${data.text}"\nReturn: { "sentiment": "positive" | "negative" | "neutral" }`],
                ]);
    
                const aiMetadata = typeof llmResponse === 'string'
                    ? JSON.parse(llmResponse)
                    : llmResponse;
    */
            const saved = await this.mentionModel.create({
                ...data,

                sentiment: 'unknown'
            });

            this.logger.log(`✅ Mention saved successfully: ${saved.id}`);
            return saved;
        } catch (error) {
            this.logger.error(
                `❌ Failed to create mention for user: ${data.userEmail}`,
                error.stack
            );
            throw error;
        }
    }

    async getMentionsByUser(
        userEmail: string,
        page: number = 1,
        limit: number = 20
    ) {
        this.logger.log(
            `📌 Fetching mentions for ${userEmail} | page: ${page}, limit: ${limit}`
        );

        const offset = (page - 1) * limit;

        try {
            const { rows, count } = await this.mentionModel.findAndCountAll({
                where: { userEmail },
                order: [['createdAt', 'DESC']],
                limit,
                offset
            });

            const totalPages = Math.ceil(count / limit);

            this.logger.log(
                `📨 Retrieved ${rows.length} mentions of ${count} total | page ${page}/${totalPages}`
            );

            return {
                data: rows,
                pagination: {
                    totalItems: count,
                    currentPage: page,
                    totalPages,
                    pageSize: limit,
                    hasNextPage: page < totalPages,
                    hasPrevPage: page > 1
                }
            };
        } catch (error) {
            this.logger.error(
                `❌ Error fetching mentions for ${userEmail}`,
                error.stack
            );
            throw error;
        }
    }

    async getMentionsByVideo(videoId: string) {
        this.logger.log(`📌 Fetching mentions for videoId: ${videoId}`);

        try {
            const mentions = await this.mentionModel.findAll({
                where: { videoId },
                order: [['createdAt', 'DESC']]
            });

            this.logger.log(
                `📨 Retrieved ${mentions.length} mentions for videoId: ${videoId}`
            );
            return mentions;
        } catch (error) {
            this.logger.error(
                `❌ Error fetching mentions for videoId: ${videoId}`,
                error.stack
            );
            throw error;
        }
    }
}
