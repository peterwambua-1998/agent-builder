import { Injectable } from '@nestjs/common';
import { BaseWebScraper } from './baseScraper';
import { PricingScraper } from './pricing-scraper.interface';
import * as cheerio from 'cheerio';

@Injectable()
export class DeepSeekScraper extends BaseWebScraper implements PricingScraper {
    provider = 'deepseek';
    url = 'https://api-docs.deepseek.com/quick_start/pricing';

    async scrape() {
        const docs = await this.loadWebPage(this.url);
        const html = docs.map((d) => d.pageContent).join('\n');
        const results = this.extractDeepSeekPricing(html);
        return { results, url: this.url };
    }

    extractDeepSeekPricing(html: string) {
        const $ = cheerio.load(html);
        const results: any[] = [];

        const table = $('table').first();
        if (!table.length) return results;

        const rows = table.find('tr');

        // --- MODEL NAMES (deepseek-chat, deepseek-reasoner)
        const modelRow = $(rows[0]).find('td');
        const model1 = $(modelRow[2]).text().trim();
        const model2 = $(modelRow[3]).text().trim();

        // --- MODEL VERSIONS
        const versionRow = $(rows[1]).find('td');
        const version1 = $(versionRow[2]).text().trim().replace(/\s+/g, ' ');
        const version2 = $(versionRow[3]).text().trim().replace(/\s+/g, ' ');

        // --- PRICES
        const priceRow_InputCacheHit = $(rows[8]).find('td');
        const priceRow_InputCacheMiss = $(rows[9]).find('td');
        const priceRow_Output = $(rows[10]).find('td');

        const inputCacheHit = this.extractPrice(
            $(priceRow_InputCacheHit[2]).text()
        );
        const inputCacheMiss = this.extractPrice(
            $(priceRow_InputCacheMiss[2]).text()
        );
        const output = this.extractPrice($(priceRow_Output[2]).text());

        // --- Build Model 1
        results.push({
            provider: this.provider,
            model: model1,
            version: version1,
            input: inputCacheHit,
            input_cache_miss_price: inputCacheMiss,
            output: output,
            url: this.url,
            last_checked: new Date().toISOString()
        });

        // --- Build Model 2
        results.push({
            provider: this.provider,
            model: model2,
            version: version2,
            input: inputCacheHit,
            input_cache_miss_price: inputCacheMiss,
            output: output,
            url: this.url,
            last_checked: new Date().toISOString()
        });

        return results;
    }

    private extractPrice(text: string): number | null {
        const match = text.match(/\$([0-9.]+)/);
        return match ? parseFloat(match[1]) : null;
    }
}
