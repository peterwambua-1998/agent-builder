import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { PlaywrightWebBaseLoader } from '@langchain/community/document_loaders/web/playwright';
import { PricingScraper } from './pricing-scraper.interface'; // your interface

@Injectable()
export class AmazonBedrockScraper implements PricingScraper {
    provider = 'amazon-bedrock';

    url = 'https://aws.amazon.com/bedrock/pricing/';

    async scrape() {
        // Load the page content using Playwright
        const docs = await this.loadWebPage(this.url);
        const content = docs.map((d) => d.pageContent).join('\n'); // Merge multiple docs

        const results: any[] = [];
        // List of known providers/models in Bedrock
        const providers = [
            'Anthropic',
            'Cohere',
            'Amazon',
            'AI21 Labs',
            'Meta',
            'Mistral AI',
            'Amazon Titan'
        ];

        // Go through each provider and look for prices in the text
        for (const provider of providers) {
            // Match lines containing provider + $price within 300 chars
            const regex = new RegExp(
                `${provider}[\\s\\S]{0,300}?\\$([0-9,.]+)`,
                'gi'
            );
            let match;
            while ((match = regex.exec(content)) !== null) {
                const price = parseFloat(match[1].replace(/,/g, ''));
                // Take a snippet of the surrounding text for reference
                const snippet = content
                    .slice(match.index, match.index + 100)
                    .replace(/\s+/g, ' ')
                    .trim();

                results.push({
                    provider,
                    model: provider, // You can refine this later if model names are more specific
                    output: price,
                    raw: snippet,
                    url: this.url,
                    last_checked: new Date().toISOString()
                });
            }
        }

        return { results, url: this.url };
    }

    async loadWebPage(url: string) {
        // Basic scheme allowlist; expand with host/IP allowlist if needed
        const u = new URL(url);
        if (!['http:', 'https:'].includes(u.protocol)) {
            throw new Error(`Unsupported URL protocol: ${u.protocol}`);
        }
        const loader = new PlaywrightWebBaseLoader(url, {
            launchOptions: {
                headless: true
            },
            gotoOptions: {
                waitUntil: 'load', // or "domcontentloaded"
                timeout: 60_000 // optional, shorten to 60s
            },
            async evaluate(page) {
                // Small wait to let dynamic content settle
                await page.waitForTimeout(5000);
                return await page.evaluate(() => document.body.innerText);
            }
        });

        const docs = await loader.load();
        return docs;
    }

    private stripHtml(html: string): string {
        // Remove script, style, noscript, iframe, etc.
        html = html
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '')
            .replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');

        // Now remove all tags
        return html.replace(/<[^>]*>/g, '');
    }

    private cleanText(text: string): string {
        return this.stripHtml(text)
            .replace(/\s+/g, ' ')
            .replace(/[\r\n]+/g, ' ')
            .replace(/ +/g, ' ')
            .trim();
    }
}
