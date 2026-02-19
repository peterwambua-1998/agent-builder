// src/pricing/scrapers/azure.scraper.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { PricingScraper } from './pricing-scraper.interface';

@Injectable()
export class AzureScraper implements PricingScraper {
    provider = 'azure';

    url =
        'https://azure.microsoft.com/en-us/pricing/details/cognitive-services/openai-service/';

    async scrape() {
        const html = await axios
            .get(this.url, {
                headers: { 'User-Agent': 'PricingBot/1.0' },
                timeout: 25000
            })
            .then((res) => res.data as string);

        const $ = cheerio.load(html);

        const results: any[] = [];

        /**
         * Note:
         * Azure pricing tables usually include columns like:
         *
         * Model | Input | Output | Unit
         *
         * or
         *
         * Model | Price | Unit
         *
         * So we need to extract dynamically.
         */

        $('table').each((_, table) => {
            const heading =
                $(table).prev('h2').text().trim() ||
                $(table).prev('h3').text().trim() ||
                'Unknown Category';

            $(table)
                .find('tbody tr')
                .each((_, row) => {
                    const cols = $(row)
                        .find('td')
                        .map((i, td) => $(td).text().trim())
                        .get();

                    // Skip empty rows
                    if (cols.length === 0) return;

                    // Configurations vary; handle different column counts:

                    if (cols.length >= 3 && /\$/i.test(cols[1])) {
                        // Example:
                        // ["gpt-4o-mini", "$0.15", "per 1M input tokens"]
                        const model = cols[0];
                        const priceStr = cols[1];
                        const unit = cols[2] || heading;

                        const price = parseFloat(
                            priceStr.replace(/[^0-9.]/g, '')
                        );

                        results.push({
                            provider: this.provider,
                            model,
                            price,
                            unit,
                            category: heading,
                            raw: cols.join(' | '),
                            url: this.url,
                            last_checked: new Date().toISOString()
                        });
                    }

                    if (cols.length >= 4 && /\$/i.test(cols[1])) {
                        // Example Azure table:
                        // ["gpt-4o", "$5", "$15", "per 1M tokens"]
                        const model = cols[0];
                        const priceInput = parseFloat(
                            cols[1].replace(/[^0-9.]/g, '')
                        );
                        const priceOutput = parseFloat(
                            cols[2].replace(/[^0-9.]/g, '')
                        );
                        const unit = cols[3] || heading;

                        results.push(
                            {
                                provider: this.provider,
                                model,
                                type: 'input',
                                price: priceInput,
                                unit,
                                category: heading,
                                raw: cols.join(' | '),
                                url: this.url,
                                last_checked: new Date().toISOString()
                            },
                            {
                                provider: this.provider,
                                model,
                                type: 'output',
                                price: priceOutput,
                                unit,
                                category: heading,
                                raw: cols.join(' | '),
                                url: this.url,
                                last_checked: new Date().toISOString()
                            }
                        );
                    }
                });
        });

        return { results, url: this.url };
    }
}
