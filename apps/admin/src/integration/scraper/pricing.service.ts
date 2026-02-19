// src/pricing/pricing.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { AlibabaScraper } from './alibabaScraper';
import { AnthropicScraper } from './anthropic.scraper';
import { AzureScraper } from './azure.scraper';
import { AmazonBedrockScraper } from './amazon-bedrock.scraper';
import { AmazonBedrockConverseScraper } from './amazonbedrockconverse.scraper';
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

// import others...

@Injectable()
export class PricingService {
    private scrapers: Record<string, any>;

    constructor(
        private alibaba: AlibabaScraper,
        private anthropic: AnthropicScraper,
        private azure: AzureScraper,
        private amazonbedrock: AmazonBedrockScraper,
        private amazonconverse: AmazonBedrockConverseScraper,
        private cerebras: CerebrasScraper,
        private cloudfare: CloudworkerAi,
        private cohere: CohereScraper,
        private deepseek: DeepSeekScraper,
        private friendli: FriendliScraper,
        private groq: GroqScraper,
        private minimax: MiniMaxScraper,
        private mistralai: MistralScraper,
        private moonshot: MoonshotScraper,
        private openai: OpenAIScraper,
        private together: TogetherAIScraper,
        private xai: XAIScraper
        // ...
    ) {
        this.scrapers = {
            anthropic: this.anthropic,
            azure: this.azure,
            'amazon bedrock': this.amazonbedrock,
            'amazon bedrock converse': this.amazonconverse,
            cerebras: this.cerebras,
            'cloudflare workers ai': this.cloudfare,
            cohere: this.cohere,
            deepseek: this.deepseek,
            friendli: this.friendli,
            groq: this.groq,
            minimax: this.minimax,
            mistralai: this.mistralai,
            moonshot: this.moonshot,
            together: this.together
        };
    }

    async getPricing(provider: string) {
        const scraper = this.scrapers[provider];

        if (!scraper) {
            throw new BadRequestException(`Unknown provider: ${provider}`);
        }

        return scraper.scrape();
    }
}
