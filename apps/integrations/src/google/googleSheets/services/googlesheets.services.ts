/*
 * Google Sheets Service
 * This service provides methods to interact with Google Sheets API
 * including creating, renaming spreadsheets, and listing sheets .
 */

import { Injectable } from '@nestjs/common';
import { GoogleSheetsAuthService } from './google-sheets-auth.service';

@Injectable()
export class GoogleSheetsService {
    constructor(private googleSheetsAuthService: GoogleSheetsAuthService) {}

    /*   * Create a new spreadsheet */
    async createNewSpreadsheet(userEmail: string, title: string) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);

        const response = await sheets.spreadsheets.create({
            requestBody: {
                properties: {
                    title
                }
            }
        });

        return {
            spreadsheetId: response.data.spreadsheetId,
            url: response.data.spreadsheetUrl,
            title: response.data.properties?.title
        };
    }

    /*
     * Rename an existing spreadsheet
     */
    async renameSpreadsheet(
        userEmail: string,
        spreadsheetId: string,
        newTitle: string
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);

        await sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [
                    {
                        updateSpreadsheetProperties: {
                            properties: {
                                title: newTitle
                            },
                            fields: 'title'
                        }
                    }
                ]
            }
        });

        return { message: `Spreadsheet renamed to "${newTitle}".` };
    }

    /**
     * list all tabs in a spreadsheet
     * @param userEmail - User's email address
     * @param spreadsheetId - ID of the spreadsheet to list tabs from
     * @returns Array of sheet objects containing title and sheetId
     * Get spreadsheet metadata including sheet IDs
     */
    async listSheets(userEmail: string, spreadsheetId: string) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        const response = await sheets.spreadsheets.get({
            spreadsheetId
        });

        return (
            response.data.sheets?.map((sheet) => ({
                title: sheet.properties?.title,
                sheetId: sheet.properties?.sheetId
            })) || []
        );
    }

    /**
     * List all spreadsheets accessible by the user
     * Uses Google Drive API to search for spreadsheet files
     * @param userEmail - User's email address
     * @returns Array of spreadsheet objects containing id, name, and url
     */
    async listSpreadsheets(userEmail: string) {
        const drive =
            await this.googleSheetsAuthService.getDriveClient(userEmail);

        const response = await drive.files.list({
            q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
            fields: 'files(id, name, webViewLink, modifiedTime, createdTime)',
            orderBy: 'modifiedTime desc',
            pageSize: 100
        });

        return (
            response.data.files?.map((file) => ({
                spreadsheetId: file.id,
                name: file.name,
                url: file.webViewLink,
                modifiedTime: file.modifiedTime,
                createdTime: file.createdTime
            })) || []
        );
    }
}
