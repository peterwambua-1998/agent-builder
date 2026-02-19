// src/pricing/interfaces/pricing-scraper.interface.ts
export interface PricingScraper<T = any> {
    provider: string; // 'openai', 'cohere', etc.
    scrape(): Promise<{ results: T[]; ur?: string }>;
}
