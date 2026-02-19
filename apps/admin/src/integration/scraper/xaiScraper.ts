import { Injectable } from '@nestjs/common';
import * as cheerio from 'cheerio';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';

export interface XAIModel {
    model: string;
    input: string | null;
    output: string | null;
}

@Injectable()
export class XAIScraper extends BaseWebScraper implements PricingScraper {
    provider = 'xai';
    url = 'https://docs.x.ai/docs/models'; // correct pricing page

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');

        const results = this.extractPricing(html);
        return { results, url: this.url };
    }

    private extractPricing(html: string): XAIModel[] {
        const $ = cheerio.load(html);
        const results: XAIModel[] = [];

        // Table rows (excluding the header)
        $('table tbody tr').each((_, row) => {
            const $row = $(row);
            const tds = $row.find('td');
            if (tds.length < 6) return;

            // --- 1. MODEL NAME ---
            const model = $row
                .find('td')
                .eq(0)
                .find('span.font-mono')
                .first()
                .text()
                .trim();

            // --- 2. MODALITIES ---
            const modalities: string[] = [];
            $row.find('td')
                .eq(1)
                .find('button svg')
                .each((_, svg) => {
                    const title = $(svg).attr('class') || '';
                    // Optional: map icons to labels — here we just store their icon type
                    modalities.push(
                        title.replace('lucide lucide-', '').split(' ')[0]
                    );
                });

            // --- 3. CAPABILITIES ---
            const capabilities: string[] = [];
            $row.find('td')
                .eq(2)
                .find('button svg')
                .each((_, svg) => {
                    const title = $(svg).attr('class') || '';
                    capabilities.push(
                        title.replace('lucide lucide-', '').split(' ')[0]
                    );
                });

            // --- 4. CONTEXT LENGTH ---
            const context =
                $row.find('td').eq(3).find('span.font-mono').text().trim() ||
                null;

            // --- 5. RATE LIMITS ---
            const tpm =
                $row.find('td').eq(4).find('span.pr-1').first().text().trim() ||
                null;
            const rpm =
                $row.find('td').eq(4).find('span.pr-1').eq(1).text().trim() ||
                null;

            // --- 6. PRICING (input + output) ---
            const priceSpans = $row
                .find('td')
                .last()
                .find("span[data-testid='usd-amount']");
            const inputPrice = priceSpans.eq(0).text().trim() || null;
            const outputPrice = priceSpans.eq(1).text().trim() || null;

            results.push({
                model,
                input: inputPrice,
                output: outputPrice
            });
        });

        return results;
    }
}
