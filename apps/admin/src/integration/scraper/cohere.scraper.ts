import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class CohereScraper extends BaseWebScraper implements PricingScraper {
    provider = 'cohere';
    url = 'https://cohere.com/pricing';

    async scrape() {
        const docs = await this.loadWebPageWithCookies(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');
        const results = this.extractModels(html);
        return { results, url: this.url };
    }

    extractModels(html: string) {
        const $ = cheerio.load(html);
        const results: any[] = [];

        // Each model card container
        $('.grid.gap-5.grid-cols-1.md\\:grid-cols-3 > div').each((_, card) => {
            const $card = $(card);

            // 1️⃣ Extract the model name
            const modelName = $card
                .find('p.text-web3-20, p.text-web3-20.lg\\:text-web3-24')
                .first()
                .text()
                .trim();

            if (!modelName) return; // skip empty cards

            // 2️⃣ Extract input price (find <p> after the 'Input' label)
            const inputPriceText = $card
                .find("p:contains('Input')")
                .parent()
                .find('p.text-web3-16, p.text-web3-16.lg\\:text-web3-18')
                .last()
                .text()
                .trim();

            // 3️⃣ Extract output price (find <p> after the 'Output' label)
            const outputPriceText = $card
                .find("p:contains('Output')")
                .parent()
                .find('p.text-web3-16, p.text-web3-16.lg\\:text-web3-18')
                .last()
                .text()
                .trim();

            const inputPrice = this.extractPrice(inputPriceText);
            const outputPrice = this.extractPrice(outputPriceText);

            results.push({
                provider: 'cohere',
                model: modelName,
                input: inputPrice,
                output: outputPrice,
                raw_input: inputPriceText,
                raw_output: outputPriceText
            });
        });

        return results;
    }

    private extractPrice(text: string): number | null {
        const match = text.match(/\$([0-9.]+)/);
        return match ? parseFloat(match[1]) : null;
    }
}
