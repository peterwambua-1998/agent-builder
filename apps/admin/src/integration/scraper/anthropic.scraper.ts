import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

export interface AnthropicModel {
    provider: 'anthropic';
    model: string;
    input: number | null;
    output: number | null;
    prompt_cache_write?: number | null;
    prompt_cache_read?: number | null;
}

@Injectable()
export class AnthropicScraper extends BaseWebScraper implements PricingScraper {
    provider = 'anthropic';
    url = 'https://www.claude.com/pricing#api';

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');
        const results = this.extractPricing(html);
        return { results, url: this.url };
    }

    private extractPricing(html: string): AnthropicModel[] {
        const $ = cheerio.load(html);
        const results: AnthropicModel[] = [];

        // --- Helper for safe parse ---
        const parse = (s?: string) => (s ? parseFloat(s) : null);

        // Each model card
        $('.card_pricing_api_wrap').each((_, card) => {
            const section = $(card);

            const title = section
                .find('.card_pricing_title_text')
                .text()
                .trim();
            if (!title) return;

            const model: AnthropicModel = {
                provider: 'anthropic',
                model: title,
                input: null,
                output: null,
                prompt_cache_write: null,
                prompt_cache_read: null
            };

            // ---- Input price ----
            const inputEl = section
                .find(".tokens_main_label:contains('Input')")
                .parent()
                .find('[data-value]')
                .first();
            if (inputEl.length) model.input = parse(inputEl.attr('data-value'));

            // ---- Output price ----
            const outputEl = section
                .find(".tokens_main_label:contains('Output')")
                .parent()
                .find('[data-value]')
                .first();
            if (outputEl.length)
                model.output = parse(outputEl.attr('data-value'));

            // ---- Prompt Caching (Write) ----
            const writeEl = section
                .find(".tokens_main_label:contains('Write')")
                .parent()
                .find('[data-value]')
                .first();
            if (writeEl.length)
                model.prompt_cache_write = parse(writeEl.attr('data-value'));

            // ---- Prompt Caching (Read) ----
            const readEl = section
                .find(".tokens_main_label:contains('Read')")
                .parent()
                .find('[data-value]')
                .first();
            if (readEl.length)
                model.prompt_cache_read = parse(readEl.attr('data-value'));

            results.push(model);
        });

        return results;
    }
}
