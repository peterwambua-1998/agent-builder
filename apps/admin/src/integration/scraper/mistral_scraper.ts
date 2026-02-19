import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class MistralScraper extends BaseWebScraper implements PricingScraper {
    provider = 'mistral';
    url = 'https://mistral.ai/pricing#api-pricing'; // Replace with the exact pricing/models URL if different

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');
        const results = this.extractPricing(html);
        return { results, url: this.url };
    }

    private extractPricing(html: string) {
        const $ = cheerio.load(html);

        const results: {
            model: string;
            price: string | null;
        }[] = [];

        // Select each model card
        $('article').each((_, el) => {
            const model = $(el).find('h3').text().trim();
            let price: string | null = null;

            // Adjust selector to match price element
            const priceElement = $(el).find('ul li p').first();
            if (priceElement.length) {
                price = priceElement.text().trim();
            }

            if (model) {
                results.push({ model, price });
            }
        });

        return results;
    }
}
