import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { PricingScraper } from './pricing-scraper.interface';

@Injectable()
export class AmazonBedrockConverseScraper implements PricingScraper {
    provider = 'amazon-bedrock-converse';

    url = 'https://aws.amazon.com/bedrock/converse/';

    async scrape(): Promise<{ results: any[]; ur?: string }> {
        const html = await axios
            .get(this.url, {
                headers: { 'User-Agent': 'PricingBot/1.0' },
                timeout: 25000
            })
            .then((res) => res.data as string);

        const $ = cheerio.load(html);

        const results: any[] = [];

        /**
         * Bedrock Converse pricing uses multiple tables such as:
         * - Converse Token Pricing
         * - Converse Request Pricing
         * - Streaming Prices
         *
         * We attach each table to the nearest <h2>/<h3>/<h4>.
         */

        $('h2, h3, h4').each((_, heading) => {
            const sectionTitle = $(heading).text().trim();

            // Find the nearest table after this heading
            const table = $(heading).nextAll('table').first();
            if (!table || table.length === 0) return;

            table.find('tbody tr').each((_, row) => {
                const cols = $(row)
                    .find('td')
                    .map((i, td) => $(td).text().trim())
                    .get();

                // Only process rows containing a price like "$0.0001"
                const priceCol = cols.find((c) => /\$[0-9]/.test(c));
                if (!priceCol) return;

                const model = cols[0] ?? 'unknown';
                const unit = cols[1] ?? sectionTitle;
                const raw = cols.join(' | ');

                const price = parseFloat(priceCol.replace(/[^0-9.]/g, ''));

                results.push({
                    provider: this.provider,
                    model,
                    unit,
                    price,
                    raw,
                    category: sectionTitle,
                    url: this.url,
                    last_checked: new Date().toISOString()
                });
            });
        });

        // <<<<<<< HEAD
        //         // MUST return an object to match interface
        return {
            results,
            ur: this.url
        };
        // =======
        //         return { results, url: this.url };
        // >>>>>>> 6fb0e004bf60a25df6ffbd0ce07088f1cb83b49c
    }
}
