import { PlaywrightWebBaseLoader } from '@langchain/community/document_loaders/web/playwright';

export abstract class BaseWebScraper {
    /**
     * Load a webpage and return its HTML content as documents
     */
    protected async loadWebPage(url: string) {
        const u = new URL(url);
        if (!['http:', 'https:'].includes(u.protocol)) {
            throw new Error(`Unsupported URL protocol: ${u.protocol}`);
        }

        const loader = new PlaywrightWebBaseLoader(url, {
            launchOptions: { headless: true },
            gotoOptions: { waitUntil: 'load', timeout: 60_000 },
            async evaluate(page) {
                await page.waitForTimeout(5000); // wait for dynamic content
                // Return full HTML of the body
                return await page.evaluate(() => document.body.innerHTML);
            }
        });

        const docs = await loader.load();
        return docs;
    }

    protected async loadWebPageWithCookies(url: string) {
        const u = new URL(url);
        if (!['http:', 'https:'].includes(u.protocol)) {
            throw new Error(`Unsupported URL protocol: ${u.protocol}`);
        }

        const loader = new PlaywrightWebBaseLoader(url, {
            launchOptions: { headless: true },
            gotoOptions: { waitUntil: 'networkidle', timeout: 60_000 },

            async evaluate(page) {
                await page.waitForLoadState('networkidle');

                // 1️⃣ Accept cookies if button exists
                try {
                    const cookieBtn = await page.$(
                        "button[data-cky-tag='optout-confirm-button'], button:has-text('Accept All')"
                    );
                    if (cookieBtn) await cookieBtn.click();
                } catch {}

                // 2️⃣ Scroll to force hydration + lazy loading
                await page.evaluate(async () => {
                    await new Promise((resolve) => {
                        let total = 0;
                        const interval = setInterval(() => {
                            window.scrollBy(0, 800);
                            total += 800;
                            if (total > document.body.scrollHeight) {
                                clearInterval(interval);
                                resolve(true);
                            }
                        }, 300);
                    });
                });

                // 3️⃣ Wait for pricing cards to appear
                await page
                    .waitForSelector("p:text('Input')", { timeout: 15000 })
                    .catch(() => {});

                // 4️⃣ Return full rendered HTML
                return await page.evaluate(
                    () => document.documentElement.outerHTML
                );
            }
        });

        return await loader.load();
    }

    /**
     * Optional: utility to clean HTML text
     */
    protected cleanText(text: string): string {
        return text
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '')
            .replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '')
            .replace(/<[^>]*>/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }
}
