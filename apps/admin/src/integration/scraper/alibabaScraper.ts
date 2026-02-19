import { Injectable } from '@nestjs/common';
import { PlaywrightWebBaseLoader } from '@langchain/community/document_loaders/web/playwright';
import { PricingScraper } from './pricing-scraper.interface';

@Injectable()
export class AlibabaScraper implements PricingScraper {
    provider = 'alibaba';
    url = 'https://www.alibabacloud.com/help/en/model-studio/model-pricing';

    async scrape() {
        const pageText = await this.loadWebPage(this.url);
        const results = [];
        return { results, url: this.url };
    }

    // Load the dynamic page content using Playwright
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
