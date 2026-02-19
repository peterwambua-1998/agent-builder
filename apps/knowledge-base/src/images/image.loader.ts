import * as Tesseract from 'tesseract.js';
import * as path from 'path';
import { validateFileType } from '../utils/file-validator';

import { Document } from '@langchain/core/documents'; // optional but helpful for typing

export async function image2text(
    imagePath: string,
    characterLimit?: number
): Promise<Document[]> {
    validateFileType(imagePath, 'image');

    const result = await Tesseract.recognize(imagePath);

    const text = characterLimit
        ? result.data.text.slice(0, characterLimit)
        : result.data.text;
    const fileName = path.basename(imagePath);

    console.log('text====');
    console.log(text);
    console.log('text====');

    return [
        new Document({
            pageContent: text,
            metadata: {
                source: imagePath,
                fileName: fileName,
                confidence: result.data.confidence,
                ocrEngine: 'tesseract.js'
            }
        })
    ];
}
