import { Document } from '@langchain/core/documents';

/**
 * Loads a text  and returns its content as a Document
 * @param text - The text content to load
 * @returns An array containing a single Document with the text content
 */
export async function loadText(
    text: string,
    userId?: string,
    dataSourceDocumentId?: string,
    dataSourceId?: string,
    projectId?: string
): Promise<Document[]> {
    const doc = new Document({
        pageContent: text,
        metadata: {
            userId,
            sourceId: dataSourceId,
            documentId: dataSourceDocumentId,
            projectId
        }
    });

    return [doc];
}
