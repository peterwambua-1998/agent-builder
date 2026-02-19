import { Document } from '@langchain/core/documents';
import * as fs from 'fs/promises';
import { PdfReader } from 'pdfreader';

import { convertPDF2Image } from './pdf2Image';
import { image2text } from '../images/image.loader';

type PageImage = {
    path: string;
    name: string;
    pageNumber: number;
};

type PageExtractionResult = {
    pages: Map<number, string>;
    totalPages: number;
};

export class PDFLoader {
    private readonly pdfFilePath: string;
    private readonly batchSize: number;
    private pdfConvertedToImage = false;

    constructor(pdfFilePath: string, batchSize: number = 5) {
        this.pdfFilePath = pdfFilePath;
        this.batchSize = batchSize;
    }

    async load(): Promise<Document[]> {
        let images: PageImage[] = [];
        const documents: Document[] = [];

        try {
            await this.validateFile();

            // -----------------------------
            // 1️⃣ Extract text + page count using pdfreader
            // -----------------------------
            const { pages: pageTextMap, totalPages } =
                await this.extractTextByPage();

            console.log(`📄 Total pages: ${totalPages}`);

            // -----------------------------
            // 2️⃣ Store text-based pages
            // -----------------------------
            for (const [page, text] of pageTextMap.entries()) {
                if (text.trim().length > 50) {
                    documents.push(
                        new Document({
                            pageContent: text.trim(),
                            metadata: {
                                page,
                                source: this.pdfFilePath,
                                extraction: 'text',
                            },
                        })
                    );
                }
            }

            // -----------------------------
            // 3️⃣ Detect pages needing OCR
            // -----------------------------
            const pagesWithoutText = Array.from(
                { length: totalPages },
                (_, i) => i + 1
            ).filter((page) => !pageTextMap.get(page)?.trim());

            // -----------------------------
            // 4️⃣ Convert PDF → images only if needed
            // -----------------------------
            let scannedImages: PageImage[] = [];

            if (pagesWithoutText.length > 0 && !this.pdfConvertedToImage) {
                images = await convertPDF2Image(this.pdfFilePath);
                this.pdfConvertedToImage = true;

                scannedImages = images.filter((img) =>
                    pagesWithoutText.includes(img.pageNumber)
                );
            }

            // -----------------------------
            // 5️⃣ OCR in batches
            // -----------------------------
            for (let i = 0; i < scannedImages.length; i += this.batchSize) {
                const batch = scannedImages.slice(i, i + this.batchSize);

                const batchDocs = await this.processImagesInBatch(batch);
                documents.push(...batchDocs);

                console.log(
                    `🧠 OCR batch ${i / this.batchSize + 1} of ${Math.ceil(
                        scannedImages.length / this.batchSize
                    )}`
                );
            }

            // -----------------------------
            // 6️⃣ Sort by page number
            // -----------------------------
            return documents.sort(
                (a, b) => a.metadata.page - b.metadata.page
            );
        } catch (error: any) {
            console.error(error.stack);
            throw new Error(`Failed to load PDF: ${error.message}`);
        } finally {
            await this.cleanup(images);
            this.pdfConvertedToImage = false; // reset flag
        }
    }

    // =====================================================
    // pdfreader: page-aware extraction (SAFE FOR SCANNED PDFs)
    // =====================================================
    private extractTextByPage(): Promise<PageExtractionResult> {
        return new Promise((resolve, reject) => {
            const pages = new Map<number, string>();
            let currentPage = 0;
            let maxPage = 0;

            new PdfReader().parseFileItems(
                this.pdfFilePath,
                (err, item) => {
                    if (err) return reject(err);

                    // EOF
                    if (!item) {
                        return resolve({
                            pages,
                            totalPages: maxPage,
                        });
                    }

                    if (item.page) {
                        currentPage = item.page;
                        maxPage = Math.max(maxPage, currentPage);

                        if (!pages.has(currentPage)) {
                            pages.set(currentPage, '');
                        }
                    }

                    if (item.text && currentPage > 0) {
                        pages.set(
                            currentPage,
                            (pages.get(currentPage) || '') +
                            item.text +
                            ' '
                        );
                    }
                }
            );
        });
    }

    // =====================================================
    // OCR processing
    // =====================================================
    private async processImagesInBatch(
        batch: PageImage[]
    ): Promise<Document[]> {
        const results = await Promise.all(
            batch.map(async (img) => {
                try {
                    const texts = await image2text(img.path);

                    return texts.map(
                        (t) =>
                            new Document({
                                pageContent: t.pageContent,
                                metadata: {
                                    page: img.pageNumber,
                                    source: this.pdfFilePath,
                                    extraction: 'ocr',
                                    hasTable: this.detectTable(
                                        t.pageContent
                                    ),
                                },
                            })
                    );
                } catch (err: any) {
                    console.warn(
                        `⚠️ OCR failed for page ${img.pageNumber}: ${err.message}`
                    );
                    return [];
                }
            })
        );

        return results.flat();
    }

    // =====================================================
    // Simple table heuristic
    // =====================================================
    private detectTable(text: string): boolean {
        const lines = text.split('\n');
        return lines.filter((l) => /\s{2,}/.test(l)).length >= 2;
    }

    // =====================================================
    // File validation
    // =====================================================
    private async validateFile(): Promise<void> {
        try {
            await fs.access(this.pdfFilePath);
            const stats = await fs.stat(this.pdfFilePath);
            if (stats.size === 0) {
                throw new Error('PDF file is empty');
            }
        } catch (err: any) {
            throw new Error(`PDF validation failed: ${err.message}`);
        }
    }

    // =====================================================
    // Cleanup temporary images
    // =====================================================
    private async cleanup(images: PageImage[]): Promise<void> {
        for (const img of images) {
            try {
                await fs.unlink(img.path);
            } catch (err: any) {
                console.warn(
                    `[WARN] Failed to delete ${img.path}: ${err.message}`
                );
            }
        }
    }
}
