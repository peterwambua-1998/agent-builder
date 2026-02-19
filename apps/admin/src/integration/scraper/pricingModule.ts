import { Module } from '@nestjs/common';
import { AnthropicScraper } from './anthropic.scraper';
import { PricingService } from './pricing.service';
import { AlibabaScraper } from './alibabaScraper';
import { AzureScraper } from './azure.scraper';
import { AmazonBedrockScraper } from './amazon-bedrock.scraper';
import { AmazonBedrockConverseScraper } from './amazonbedrockconverse.scraper';
import { PricingController } from './pricing.controller';
import { CerebrasScraper } from './cerebras.scraper';
import { CloudworkerAi } from './cloudfare.scraper';
import { CohereScraper } from './cohere.scraper';
import { DeepSeekScraper } from './deepseekScraper';
import { FriendliScraper } from './friendliai.scraper';
import { GroqScraper } from './groqScraper';
import { MiniMaxScraper } from './minimax.scraper';
import { MistralScraper } from './mistral_scraper';
import { MoonshotScraper } from './moonshot_scraper';
import { OpenAIScraper } from './openai_scraper';
import { TogetherAIScraper } from './togetherai';
import { XAIScraper } from './xaiScraper';

@Module({
    providers: [
        PricingService,
        AnthropicScraper,
        AlibabaScraper,
        AzureScraper,
        AmazonBedrockScraper,
        AmazonBedrockConverseScraper,
        CerebrasScraper,
        CloudworkerAi,
        CohereScraper,
        DeepSeekScraper,
        FriendliScraper,
        GroqScraper,
        MiniMaxScraper,
        MistralScraper,
        MoonshotScraper,
        OpenAIScraper,
        TogetherAIScraper,
        XAIScraper
    ],
    controllers: [PricingController],
    exports: [PricingService]
})
export class PricingModule {}
