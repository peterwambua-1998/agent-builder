import { convertPDF } from 'pdf2image';
import * as path from 'path';

/**
 * Converts each page of a PDF file to a JPG image.
 *
 * Why:
 * In the context of the knowledge-base app, many uploaded PDFs are scanned documents (images, not text).
 * To enable further processing—such as OCR for text extraction, previewing in the UI, or annotation—
 * we need each page as an image file. This function provides that conversion step.
 *
 * Edge Cases:
 * - Corrupt or encrypted PDFs will fail to convert and should be handled by upstream error handling.
 * - Very large PDFs may result in many images and high disk usage.
 * - Non-standard page sizes or orientations may affect image output.
 */

export async function convertPDF2Image(
    pdfPath: string
): Promise<{ path: string; name: string, pageNumber: number }[]> {
    try {
        const options = {
            outputType: 'jpg'
        };

        const pageList = await convertPDF(pdfPath, options);
        console.log('Converted pages:', pageList);
        const images = pageList.map(({ path, name }, index) => ({
            path,
            name,
            pageNumber: index + 1 // 1-based page numbers
        }));


        return images;
    } catch (error) {
        // this.logger.error(`Failed to convert PDF to images: ${error.message || error}`, error.stack);
        throw new Error(
            `Failed to convert PDF to images: ${error.message || error}`
        );
    }
}
