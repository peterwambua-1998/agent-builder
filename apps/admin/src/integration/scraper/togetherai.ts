import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

interface TogetherModel {
    model: string;
    family?: string;
    input: string;
    output: string;
}

@Injectable()
export class TogetherAIScraper
    extends BaseWebScraper
    implements PricingScraper
{
    provider = 'togetherai';
    url = 'https://www.together.ai/pricing'; // use actual URL if different

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');
        const results = this.extractPricing(html);
        return { results, url: this.url };
    }

    extractPricing(html: string) {
        const $ = cheerio.load(html);
        const results: TogetherModel[] = [];

        $(
            'table[fs-list-element="table"] tbody[fs-list-element="list"] tr[fs-list-element="item"]'
        ).each((_, row) => {
            const $row = $(row);
            const tds = $row.find('td');
            if (tds.length < 3) return;

            const name = $row
                .find('td')
                .first()
                .find('p.text-weight-medium')
                .first()
                .text()
                .trim();
            const family =
                $row
                    .find('td')
                    .first()
                    .find('p[fs-list-field="family"]')
                    .first()
                    .text()
                    .trim() || undefined;
            const input = $row
                .find('td')
                .eq(1)
                .find('p[data-price]')
                .first()
                .text()
                .trim();
            const output = $row
                .find('td')
                .eq(2)
                .find('p[data-price]')
                .first()
                .text()
                .trim();

            if (input) {
                results.push({ model: name, family, input, output });
            }
        });

        return results;
    }
}
