import { Injectable } from '@nestjs/common';
import { PricingScraper } from './pricing-scraper.interface'; // adjust the path
import * as cheerio from 'cheerio';
import { BaseWebScraper } from './baseScraper';

@Injectable()
export class MoonshotScraper extends BaseWebScraper implements PricingScraper {
    provider = 'moonshot';
    url = 'https://platform.moonshot.ai/docs/pricing/chat#product-pricing';

    async scrape() {
        // Load webpage(s) using the base scraper
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');

        const results = this.extractPricing(html);
        return { results, url: this.url };
    }

    private extractPricing(html: string) {
        const $ = cheerio.load(html);
        const results: any = [];

        $('table tbody tr').each((_, el) => {
            const tds = $(el).find('td');

            const model = $(tds[0]).text().trim();
            const input = $(tds[2]).text().trim();
            const inputPriceCacheMiss = $(tds[3]).text().trim();
            const output = $(tds[4]).text().trim();

            if (model) {
                results.push({
                    model,
                    input,
                    inputPriceCacheMiss,
                    output
                });
            }
        });

        return results;
    }
}
