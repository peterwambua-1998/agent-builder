/*
 * this service handles the Google Sheets integration
 * it provides methods to create, rename, and delete for the data in the google sheets
 * Supports comprehensive CRUD operations for spreadsheets, sheets, rows, and columns
 */

import { Injectable } from '@nestjs/common';
import { GoogleSheetsAuthService } from './google-sheets-auth.service';

@Injectable()
export class GoogleSheetsDataService {
    constructor(private googleSheetsAuthService: GoogleSheetsAuthService) {}

    // ==================== DATA OPERATIONS ====================

    // 📘 CREATE: Append new row(s) to sheet
    async appendRow(
        userEmail: string,
        spreadsheetId: string,
        range: string, // e.g., "Sheet1!A1"
        values: any[][]
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.values.append({
            spreadsheetId,
            range,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values }
        });
    }

    // 📘 READ: Get data from a specific range
    async readSheetData(
        userEmail: string,
        spreadsheetId: string,
        range: string // e.g., "Sheet1!A1:B10" to read whole sheet use "Sheet1"
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        const result = await sheets.spreadsheets.values.get({
            spreadsheetId,
            range
        });
        return result.data;
    }

    // ✏️ UPDATE: Update existing values in a range
    async updateRange(
        userEmail: string,
        spreadsheetId: string,
        range: string,
        values: any[][]
    ) {
        console.log('peter2');

        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.values.update({
            spreadsheetId,
            range,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values, majorDimension: 'ROWS' }
        });
    }

    // ❌ DELETE: Clear values from a range (simulate delete)
    async clearRange(userEmail: string, spreadsheetId: string, range: string) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.values.clear({
            spreadsheetId,
            range
        });
    }

    // ==================== ROW OPERATIONS ====================

    /**
     * Insert rows into a sheet
     * @param sheetId - The ID of the sheet (not the spreadsheet ID)
     * @param startIndex - Starting row index (0-based)
     * @param endIndex - Ending row index (exclusive)
     */
    async insertRows(
        userEmail: string,
        spreadsheetId: string,
        sheetId: number,
        startIndex: number,
        endIndex: number,
        inheritFromBefore: boolean = false
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [
                    {
                        insertDimension: {
                            range: {
                                sheetId,
                                dimension: 'ROWS',
                                startIndex,
                                endIndex
                            },
                            inheritFromBefore
                        }
                    }
                ]
            }
        });
    }

    /**
     * Delete rows from a sheet
     * @param sheetId - The ID of the sheet (not the spreadsheet ID)
     * @param startIndex - Starting row index (0-based)
     * @param endIndex - Ending row index (exclusive)
     */
    async deleteRows(
        userEmail: string,
        spreadsheetId: string,
        sheetId: number,
        startIndex: number,
        endIndex: number
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [
                    {
                        deleteDimension: {
                            range: {
                                sheetId,
                                dimension: 'ROWS',
                                startIndex,
                                endIndex
                            }
                        }
                    }
                ]
            }
        });
    }

    /**
     * Read a specific row
     * @param range - e.g., "Sheet1!1:1" for row 1
     */
    async readRow(userEmail: string, spreadsheetId: string, range: string) {
        return this.readSheetData(userEmail, spreadsheetId, range);
    }

    /**
     * Update a specific row
     * @param range - e.g., "Sheet1!1:1" for row 1
     */
    async updateRow(
        userEmail: string,
        spreadsheetId: string,
        range: string,
        values: any[][]
    ) {
        try {
            console.log('range', range);
            let res = this.updateRange(userEmail, spreadsheetId, range, values);
            console.log('update', res);
            return res;
        } catch (error) {
            console.log('error', error);
        }
    }

    // ==================== COLUMN OPERATIONS ====================

    /**
     * Insert columns into a sheet
     * @param sheetId - The ID of the sheet (not the spreadsheet ID)
     * @param startIndex - Starting column index (0-based, A=0, B=1, etc.)
     * @param endIndex - Ending column index (exclusive)
     */
    async insertColumns(
        userEmail: string,
        spreadsheetId: string,
        sheetId: number,
        startIndex: number,
        endIndex: number,
        inheritFromBefore: boolean = false
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [
                    {
                        insertDimension: {
                            range: {
                                sheetId,
                                dimension: 'COLUMNS',
                                startIndex,
                                endIndex
                            },
                            inheritFromBefore
                        }
                    }
                ]
            }
        });
    }

    /**
     * Delete columns from a sheet
     * @param sheetId - The ID of the sheet (not the spreadsheet ID)
     * @param startIndex - Starting column index (0-based)
     * @param endIndex - Ending column index (exclusive)
     */
    async deleteColumns(
        userEmail: string,
        spreadsheetId: string,
        sheetId: number,
        startIndex: number,
        endIndex: number
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [
                    {
                        deleteDimension: {
                            range: {
                                sheetId,
                                dimension: 'COLUMNS',
                                startIndex,
                                endIndex
                            }
                        }
                    }
                ]
            }
        });
    }

    /**
     * Read a specific column
     * @param range - e.g., "Sheet1!A:A" for column A
     */
    async readColumn(userEmail: string, spreadsheetId: string, range: string) {
        return this.readSheetData(userEmail, spreadsheetId, range);
    }

    /**
     * Update a specific column
     * @param range - e.g., "Sheet1!A:A" for column A
     */
    async updateColumn(
        userEmail: string,
        spreadsheetId: string,
        range: string,
        values: any[][]
    ) {
        return this.updateRange(userEmail, spreadsheetId, range, values);
    }

    // ==================== SHEET OPERATIONS ====================

    /**
     * Get sheet ID by sheet name
     * Helper method to get the numeric sheet ID from a sheet name
     */
    async getSheetId(
        userEmail: string,
        spreadsheetId: string,
        sheetName: string
    ): Promise<number | null> {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        const response = await sheets.spreadsheets.get({
            spreadsheetId
        });

        const sheet = response.data.sheets?.find(
            (s) => s.properties?.title === sheetName
        );

        if (!sheet || sheet.properties?.sheetId === undefined) {
            throw new Error(`Sheet "${sheetName}" not found in spreadsheet`);
        }

        return sheet.properties.sheetId;
    }

    /**
     * Delete a sheet by name
     */
    async deleteSheet(
        userEmail: string,
        spreadsheetId: string,
        sheetId: number
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [
                    {
                        deleteSheet: {
                            sheetId
                        }
                    }
                ]
            }
        });
    }

    /**
     * Batch update - for complex operations
     * Allows multiple operations in a single request
     */
    async batchUpdate(
        userEmail: string,
        spreadsheetId: string,
        requests: any[]
    ) {
        const sheets =
            await this.googleSheetsAuthService.getSheetsClient(userEmail);
        return sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests
            }
        });
    }
}
