import { SitemapLoader } from "@langchain/community/document_loaders/web/sitemap";
import { enforceCharacterLimit } from "../documents/document.loader";
import { cleanText } from "../web/web.loader";



/**
 * Loads all pages from a sitemap, cleans their content, and optionally enforces a character limit
 * @param sitemapUrl - The URL of the sitemap
 * @param characterLimit - Optional character limit per document
 * @returns Cleaned documents
 */
export async function loadSitemapUrls(
    sitemapUrl: string,
    characterLimit: number | null
) {
    const loader = new SitemapLoader(sitemapUrl);
    let docs = await loader.load();
    console.log(`Loaded ${docs} documents from sitemap.`);
    // Clean the text content of each document
    const cleanedDocs = docs.map(doc => ({
        ...doc,
        pageContent: cleanText(doc.pageContent)
    }));


    // Enforce character limit if specified
    const limitedDocs = enforceCharacterLimit(cleanedDocs, characterLimit);

    return limitedDocs;
}
