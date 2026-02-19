import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class MiniMaxScraper extends BaseWebScraper implements PricingScraper {
    provider = 'minimax';
    url = 'https://platform.minimax.io/docs/pricing/pay-as-you-go#text';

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
            input: string | null;
            output: string | null;
        }[] = [];

        // find the table rows under the text pricing table
        $('table tbody tr').each((_, tr) => {
            const $tr = $(tr);
            const cols = $tr
                .find('td')
                .map((_, td) => $(td).text().trim())
                .get();

            // Expect at least 3 columns: model, input, output
            if (cols.length >= 3) {
                const model = cols[0];
                const input = cols[1];
                const output = cols[2];

                results.push({
                    model,
                    input: input || null,
                    output: output || null
                });
            }
        });

        return results;
    }
}
