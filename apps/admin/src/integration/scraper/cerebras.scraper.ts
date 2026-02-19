import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class CerebrasScraper extends BaseWebScraper implements PricingScraper {
    provider = 'cerebras';
    url = 'https://www.cerebras.ai/pricing';

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const htmlContent = docs.map((d) => d.pageContent).join('\n');

        const results = this.extractCerebrasPricing(htmlContent);
        return { results, url: this.url };
    }

    extractCerebrasPricing(html: string) {
        const results: { model: string; input: number; output: number }[] = [];
        const $ = cheerio.load(html);

        // Find the table rows inside tbody
        $('table tbody tr').each((_, row) => {
            const cols = $(row)
                .find('td')
                .map((_, td) => $(td).text().trim())
                .get();

            if (cols.length >= 4) {
                const model = cols[0];
                const inputPriceRaw = cols[2];
                const outputPriceRaw = cols[3];

                const input =
                    parseFloat(inputPriceRaw.replace(/[^0-9.]/g, '')) || 0;
                const output =
                    parseFloat(outputPriceRaw.replace(/[^0-9.]/g, '')) || 0;

                results.push({ model, input, output });
            }
        });

        return results;
    }
}
