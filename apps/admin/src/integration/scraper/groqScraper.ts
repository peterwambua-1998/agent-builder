import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class GroqScraper extends BaseWebScraper implements PricingScraper {
    provider = 'groq';
    url = 'https://groq.com/pricing';

    async scrape() {
        // Load the web page content
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');

        const results = this.extractGroqPricing(html);
        return { results, url: this.url };
    }

    private extractGroqPricing(html: string) {
        const $ = cheerio.load(html);
        const rows = $('table.type-ui-1 tbody tr');
        const data: any = [];

        rows.each((_, row) => {
            const cols = $(row).find(
                '.PricingTable_pricingTable-table__contents-inner__IXD5F span'
            );
            if (cols.length >= 4) {
                const modelName = $(cols[0]).text().trim();
                const input = $(cols[2]).text().trim();
                const output = $(cols[3]).text().trim();

                data.push({
                    modelName,
                    input,
                    output
                });
            }
        });

        return data;
    }
}
