import {
    Injectable,
    InternalServerErrorException,
    Logger
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { IntergrationService } from '../services/myModels';

@Injectable()
export class EnhanceTextChild {
    private readonly logger = new Logger(EnhanceTextChild.name);

    constructor(
        private configService: ConfigService,
        private readonly integrationService: IntergrationService
    ) { }

    async enhanceText(dto: {
        userText: string;
        selectedModel?: string;
        userId: string;
    }): Promise<any> {
        try {
            const { userText, selectedModel, userId } = dto;

            const model = await this.integrationService.getMyModel(
                userId,
                selectedModel
            );

            // Direct invocation with proper message structure
            const messages = [
                {
                    role: 'system',
                    content: `
                        Rephrase the following text to improve its clarity, professionalism, and friendliness while ensuring that each rewording is different from the original. 
                        Strive for diverse sentence structures and different word choices while keeping the original meaning intact. 
                        Ensure the tone is polite, engaging, and easy to understand. Be creative and dynamic.
                        Never include how your thinking. 


                        === IMPORTANT RULES TO FOLLOW====
                            1. Return only the improved version without any explanations or preamble.
                            2. Never include how your thinking part in the response.
                            3. ONLY return the improved text only
                    `
                },
                {
                    role: 'user',
                    content: userText
                }
            ];

            const aiRes = await model.invoke(messages);

            console.log('Enhanced text:', aiRes);

            return {
                text: aiRes.content as string
            }
        } catch (error) {
            this.logger.error('Failed to enhance text', error.stack);
            throw new InternalServerErrorException(error);
        }
    }
}
