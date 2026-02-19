/*
 * Tab related services for Google Sheets integration
 * Handles creation, deletion, renaming, and table creation in Google Sheets
 */

import {
    Injectable,
    InternalServerErrorException,
    Logger
} from '@nestjs/common';
import { GoogleSheetsAuthService } from './google-sheets-auth.service';
import { GoogleSheetsDataService } from './google-sheets-data.service';

@Injectable()
export class GoogleSheetsTabService {
    private readonly logger = new Logger(GoogleSheetsTabService.name);

    constructor(
        private readonly googleSheetsAuthService: GoogleSheetsAuthService,
        private readonly googleSheetDataService: GoogleSheetsDataService
    ) {}

    /**
     * 🟢 Centralized error handler
     */
    private handleError(action: string, error: unknown): never {
        const err = error as Error;
        this.logger.error(`❌ ${action} failed: ${err.message}`, err.stack);
        throw new InternalServerErrorException(`Failed to ${action}`, {
            cause: err
        });
    }

    /**
     * 🧩 Create a new sheet/tab in an existing spreadsheet
     */
    async createSheet(userEmail: string, sheetTitle: string) {
        try {
            this.logger.log(
                `📄 Creating new sheet "${sheetTitle}" in spreadsheet...`
            );
            const sheets =
                await this.googleSheetsAuthService.getSheetsClient(userEmail);

            const resource = {
                properties: {
                    title: sheetTitle
                }
            };

            const response = await sheets.spreadsheets.create({
                resource,
                fields: 'spreadsheetId'
            } as any);

            this.logger.log(`✅ Sheet "${sheetTitle}" created successfully.`);
            return {
                spreadSheetId: response.data.spreadsheetId,
                sheetData: response.data
            };
        } catch (error) {
            this.handleError(`create sheet "${sheetTitle}"`, error);
        }
    }

    /**
     * 🗑️ Delete a sheet/tab from a spreadsheet
     */
    async deleteSheet(
        userEmail: string,
        spreadsheetId: string,
        sheetId: number
    ) {
        try {
            this.logger.log(
                `🗑️ Deleting sheet ID ${sheetId} from spreadsheet ${spreadsheetId}...`
            );
            const sheets =
                await this.googleSheetsAuthService.getSheetsClient(userEmail);

            await sheets.spreadsheets.batchUpdate({
                spreadsheetId,
                requestBody: {
                    requests: [
                        {
                            deleteSheet: { sheetId }
                        }
                    ]
                }
            });

            this.logger.log(
                `✅ Sheet with ID ${sheetId} deleted successfully.`
            );
            return `Sheet with ID ${sheetId} deleted.`;
        } catch (error) {
            this.handleError(`delete sheet ID ${sheetId}`, error);
        }
    }

    /**
     * ✏️ Rename an existing sheet
     */
    async renameSheet(
        userEmail: string,
        spreadsheetId: string,
        sheetId: number,
        newTitle: string
    ) {
        try {
            this.logger.log(
                `✏️ Renaming sheet ID ${sheetId} to "${newTitle}"...`
            );
            const sheets =
                await this.googleSheetsAuthService.getSheetsClient(userEmail);

            await sheets.spreadsheets.batchUpdate({
                spreadsheetId,
                requestBody: {
                    requests: [
                        {
                            updateSheetProperties: {
                                properties: { sheetId, title: newTitle },
                                fields: 'title'
                            }
                        }
                    ]
                }
            });

            this.logger.log(`✅ Sheet ${sheetId} renamed to "${newTitle}".`);
            return `Sheet ${sheetId} renamed to "${newTitle}".`;
        } catch (error) {
            this.handleError(`rename sheet ID ${sheetId}`, error);
        }
    }

    /**
     * 📊 Create a table (headers + data) in a new sheet
     */
    async createTable(
        userEmail: string,
        spreadsheetId: string,
        sheetName: string,
        headers: string[],
        rows: any[][]
    ) {
        try {
            this.logger.log(
                `📊 Creating table "${sheetName}" in spreadsheet ${spreadsheetId}...`
            );

            // 1️⃣ Create a new sheet/tab
            await this.createSheet(userEmail, sheetName);

            // 2️⃣ Prepare header + rows (the table content)
            const values = [headers, ...rows];
            const range = `${sheetName}!A1`;

            // 3️⃣ Write the data into the new sheet
            await this.googleSheetDataService.updateRange(
                userEmail,
                spreadsheetId,
                range,
                values
            );

            this.logger.log(
                `✅ Table '${sheetName}' created with ${rows.length} data rows.`
            );
            return {
                message: `✅ Table '${sheetName}' created successfully.`,
                sheetName,
                totalRows: rows.length
            };
        } catch (error) {
            this.handleError(`create table "${sheetName}"`, error);
        }
    }
}
