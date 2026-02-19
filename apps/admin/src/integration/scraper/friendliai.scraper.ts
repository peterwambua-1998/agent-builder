import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class FriendliScraper extends BaseWebScraper implements PricingScraper {
    provider = 'friendli';
    url = 'https://friendli.ai/pricing';

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');

        const results = this.extractModels(html);
        return { results, url: this.url };
    }

    extractModels(html: string) {
        const $ = cheerio.load(html);
        const results: any[] = [];

        // 🔍 Find all pricing rows inside the large pricing table
        $('.w-full.overflow-hidden .flex.items-center.justify-between').each(
            (_, row) => {
                const $row = $(row);

                // Model name (first column)
                const modelName = $row
                    .find('p.text-website-text-default')
                    .first()
                    .text()
                    .trim();
                if (!modelName) return;

                // Price (second column)
                const priceText = $row
                    .find('p.text-fg-faiblue-default')
                    .text()
                    .trim();
                if (!priceText) return;

                // Determine price type
                const priceType =
                    priceText.includes('input') || priceText.includes('output')
                        ? 'per_1m_tokens'
                        : 'per_second';

                // Parse input/output prices
                let inputPrice: number | null = null;
                let outputPrice: number | null = null;

                if (priceType === 'per_1m_tokens') {
                    const match = priceText.match(
                        /\$(\d*\.?\d*) input,?\s*\$(\d*\.?\d*) output/
                    );
                    if (match) {
                        inputPrice = parseFloat(match[1]);
                        outputPrice = parseFloat(match[2]);
                    } else {
                        // Single input token price (e.g. "$0.1")
                        const singlePrice = priceText.match(/\$(\d*\.?\d*)/);
                        if (singlePrice) {
                            inputPrice = parseFloat(singlePrice[1]);
                        }
                    }
                } else {
                    // per-second price
                    const perSecond = priceText.match(/\$(\d*\.?\d*)/);
                    if (perSecond) {
                        inputPrice = parseFloat(perSecond[1]);
                    }
                }

                results.push({
                    provider: 'friendli',
                    model: modelName,
                    price_type: priceType,
                    input_price: inputPrice,
                    output_price: outputPrice,
                    raw: priceText
                });
            }
        );

        return results;
    }
}
