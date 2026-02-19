import * as XLSX from 'xlsx';
import { Document } from '@langchain/core/documents';

/**
 * Loads data from an Excel file and converts each sheet into a LangChain Document.
 * Each sheet becomes one Document with the sheet name as metadata.
 */
export class ExcelLoader {
    private readonly excelFilePath: string;

    constructor(excelFilePath: string) {
        this.excelFilePath = excelFilePath;
    }

    async load(): Promise<Document[]> {
        try {
            const workbook = XLSX.readFile(this.excelFilePath);
            const documents: Document[] = [];

            for (const sheetName of workbook.SheetNames) {
                const sheet = workbook.Sheets[sheetName];
                const jsonData: any[][] = XLSX.utils.sheet_to_json(sheet, {
                    header: 1
                });

                const textContent = jsonData
                    .map((row) => row.join(' | '))
                    .join('\n');

                documents.push(
                    new Document({
                        pageContent: textContent,
                        metadata: { sheet: sheetName }
                    })
                );
            }

            return documents;
        } catch (error: any) {
            throw new Error(
                `Failed to load the Excel file: ${error.message || error}`
            );
        }
    }
}
