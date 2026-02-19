// import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { CSVLoader } from '@langchain/community/document_loaders/fs/csv';
import { DocxLoader } from '@langchain/community/document_loaders/fs/docx';
import { PPTXLoader } from '@langchain/community/document_loaders/fs/pptx';
import { TextLoader } from './textLoader'; 
import { PDFLoader } from './pdfLoader';
import * as path from 'path';
import { Document } from '@langchain/core/documents';
import { ExcelLoader } from './excel.loader';
import { UnstructuredLoader } from '@langchain/community/document_loaders/fs/unstructured';

const loaderMap: Record<string, any> = {
    '.pdf': PDFLoader,
    '.csv': CSVLoader,
    '.docx': DocxLoader,
    '.pptx': PPTXLoader,
    '.txt': TextLoader,
    '.xlsx': ExcelLoader,
    '.xls': ExcelLoader
};

function getFileExtension(filePath: string): string {
    return path.extname(filePath).toLowerCase();
}

export async function getLoader(filePath: string): Promise<Document[]> {
    const ext = getFileExtension(filePath);
    const LoaderClass = loaderMap[ext];

    if (!LoaderClass) {
        throw new Error(`Unsupported file type: ${ext}`);
    }

    const loader:
        | PDFLoader
        | CSVLoader
        | DocxLoader
        | PPTXLoader
        | TextLoader
        | ExcelLoader = new LoaderClass(filePath);

    console.log('loader', loader);

    return await loader.load();
}

export async function loadDocument(
    filePath: string,
    characterLimit: number | null
): Promise<Document[]> {
    try {
        const docs = await getLoader(filePath);
        const limitedDocs = enforceCharacterLimit(docs, characterLimit);
        return limitedDocs;
    } catch (error) {
        console.error('Error loading document:', error);
        throw error;
    }
}

export function enforceCharacterLimit(
    docs: Document[],
    limit: number | null
): Document[] {
    const limitedDocs: Document[] = [];

    console.log('limit == null', limit == null)

    // No limit for enterprise or undefined
    if (limit == null || limit == 0) {
        for (const doc of docs) {
            limitedDocs.push(
                new Document({
                    pageContent: doc.pageContent,
                    metadata: doc.metadata
                })  // <-- Removed the extra ); here
            );
        }
        console.log('no limit  ', limitedDocs);
        return limitedDocs;
    }

    let total = 0;


    for (const doc of docs) {
        const text = doc.pageContent;

        if (!text) continue;

        if (total + text.length <= limit) {
            total += text.length;
            limitedDocs.push(doc);
        } else {
            // Remaining allowed characters
            const remaining = limit - total;

            if (remaining <= 0) break;

            limitedDocs.push(
                new Document({
                    pageContent: text.slice(0, remaining),
                    metadata: doc.metadata
                })
            );

            break;
        }
    }
    console.log({ total, limit }, 4444444444, limitedDocs);

    return limitedDocs;
}
