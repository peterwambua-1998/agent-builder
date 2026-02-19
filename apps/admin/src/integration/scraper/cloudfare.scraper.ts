import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class CloudworkerAi extends BaseWebScraper implements PricingScraper {
    provider = 'cloudflare-workers-ai';
    url =
        'https://developers.cloudflare.com/workers-ai/platform/pricing/#llm-model-pricing';

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const htmlContent = docs.map((d) => d.pageContent).join('\n');

        const results = this.extractWorkerAiPricing(htmlContent);
        return { results, url: this.url };
    }

    extractWorkerAiPricing(html: string) {
        const results: any[] = [];
        const $ = cheerio.load(html);

        $('table tbody tr').each((_, row) => {
            const cols = $(row)
                .find('td')
                .map((_, td) => $(td).text().trim())
                .get();

            if (cols.length < 2) return;

            const model = cols[0];
            const priceCell = cols[1];

            // Regex to extract the two prices
            const priceMatches = priceCell.match(/\$([0-9.]+)/g);

            if (!priceMatches || priceMatches.length < 2) return;

            const input = parseFloat(priceMatches[0].replace('$', ''));
            const output = parseFloat(priceMatches[1].replace('$', ''));

            results.push({
                provider: this.provider,
                model,
                input,
                output,
                raw: priceCell,
                url: this.url,
                last_checked: new Date().toISOString()
            });
        });

        return results;
    }
}
