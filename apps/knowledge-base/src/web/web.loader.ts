import { PlaywrightWebBaseLoader } from '@langchain/community/document_loaders/web/playwright';
import { enforceCharacterLimit } from '../documents/document.loader';

/**
 * Loads a web page using PlaywrightWebBaseLoader.
 * @param url - The URL of the web page to load
 * @returns Documents extracted from the page
 */

export async function loadWebPage(url: string) {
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

function stripHtml(html: string): string {
    // Remove script, style, noscript, iframe, etc.
    html = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '')
        .replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');

    // Now remove all tags
    return html.replace(/<[^>]*>/g, '');
}

export function cleanText(text: string): string {
    return stripHtml(text)
        .replace(/\s+/g, ' ')
        .replace(/[\r\n]+/g, ' ')
        .replace(/ +/g, ' ')
        .trim();
}

export async function loadCleanedWebPages(
    url: string,
    characterLimit: number | null
) {
    const docs = await loadWebPage(url);

    const cleanedDocs = docs.map((doc) => ({
        metadata: doc.metadata,
        pageContent: cleanText(doc.pageContent)
    }));

    const limitedDocs = enforceCharacterLimit(cleanedDocs, characterLimit);

    return limitedDocs;
}
