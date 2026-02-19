import { Document } from '@langchain/core/documents';
import * as fs from 'fs/promises';

export class TextLoader {
    constructor(private filePath: string) {}

    async load(): Promise<Document[]> {
        try {
            const text = await fs.readFile(this.filePath, 'utf-8');
            
            return [
                new Document({
                    pageContent: text,
                    metadata: {
                        source: this.filePath,
                    },
                }),
            ];
        } catch (error) {
            console.error('Error loading text file:', error);
            throw error;
        }
    }
}