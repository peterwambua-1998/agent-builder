import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Document } from '@langchain/core/documents';

export async function splitDocuments(
    documents: Document[]
): Promise<Document[]> {
    const splitter = new RecursiveCharacterTextSplitter({
        // separators: ["\n\n", "\n", " ", "\"",],
        chunkSize: 1000,
        chunkOverlap: 200
    });

    console.log('---Documents---');
    console.dir(
        documents.map((msg) => ({
            id: msg.id,
            content: JSON.stringify(msg.pageContent)
        })),
        { depth: null }
    );

    return await splitter.splitDocuments(documents);
}
