import { Injectable } from '@nestjs/common';
import { PricingScraper } from './pricing-scraper.interface'; // adjust the path
import * as cheerio from 'cheerio';
import { BaseWebScraper } from './baseScraper';

@Injectable()
export class OpenAIScraper extends BaseWebScraper implements PricingScraper {
    provider = 'openai';
    url = 'https://openai.com/api/pricing/';

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');
        const results = this.extractPricing(html);
        return { results, url: this.url };
    }

    private extractPricing(html: string) {
        const $ = cheerio.load(html);

        const models: { name: string; input: string; output: string }[] = [];

        $('tbody tr').each((_, el) => {
            const tds = $(el).find('td');
            const name = $(tds[0]).text().trim();
            const input = $(tds[1]).text().trim();
            const output = $(tds[2]).text().trim();

            models.push({ name, input, output });
        });

        return models;
    }
}
