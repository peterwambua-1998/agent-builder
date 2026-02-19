import { handleRequest } from '../../utils/handle-request';
import { GoogleSheetsDataService } from './services/google-sheets-data.service';
import { GoogleSheetsTabService } from './services/google-sheets-tab.service';
import { GoogleSheetsService, GoogleSheetsAuthService } from './services';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { Controller } from '@nestjs/common';

@Controller()
export class GoogleSheetsController {
    constructor(
        private googleSheetsDataService: GoogleSheetsDataService,
        private googleSheetsTabService: GoogleSheetsTabService,
        private googleSheetsService: GoogleSheetsService,
        private googleSheetsAuthService: GoogleSheetsAuthService
    ) {}

    // logoutUser
    @MessagePattern('sheets.logoutUser')
    async logoutUser(@Payload() userId: string) {
        return handleRequest(
            () => this.googleSheetsAuthService.deleteGoogleSheetsUser(userId),
            'Failed to logout user'
        );
    }

    //GOOGLE SHEETS METHODS

    @MessagePattern('sheets.createNewSpreadsheet')
    async createNewSpreadsheet(
        @Payload() data: { userEmail: string; title: string }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsService.createNewSpreadsheet(
                    data.userEmail,
                    data.title
                ),
            'Failed to create new spreadsheet'
        );
    }

    @MessagePattern('sheets.rename')
    async renameSpreadsheet(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            newTitle: string;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsService.renameSpreadsheet(
                    data.userEmail,
                    data.spreadsheetId,
                    data.newTitle
                ),
            'Failed to rename spreadsheet'
        );
    }

    @MessagePattern('sheets.listTabs')
    async listAllSheets(
        @Payload() data: { userEmail: string; spreadsheetId: string }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsService.listSheets(
                    data.userEmail,
                    data.spreadsheetId
                ),
            'Failed to list all sheets'
        );
    }

    @MessagePattern('sheets.listSpreadsheets')
    async listSpreadsheets(@Payload() data: { userEmail: string }) {
        return handleRequest(
            () => this.googleSheetsService.listSpreadsheets(data.userEmail),
            'Failed to list spreadsheets'
        );
    }

    // TAB SERVICE METHODS
    @MessagePattern('sheets.createTab')
    async createTab(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            title: string;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsTabService.createSheet(
                    data.userEmail,
                    data.title
                ),
            'Failed to create tab'
        );
    }

    @MessagePattern('sheets.deleteTab')
    async deleteTab(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsTabService.deleteSheet(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetId
                ),
            'Failed to delete tab'
        );
    }

    @MessagePattern('sheets.renameTab')
    async renameTab(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            newTitle: string;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsTabService.renameSheet(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetId,
                    data.newTitle
                ),
            'Failed to rename tab'
        );
    }

    // GOOGLE SHEETS DATA METHODS
    @MessagePattern('sheets.getSheetData')
    async getSheetData(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string; // e.g., "Sheet1!A1:B10" to read whole sheet use "Sheet1"
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.readSheetData(
                    data.userEmail,
                    data.spreadsheetId,
                    data.range
                ),
            'Failed to get sheet data'
        );
    }

    @MessagePattern('sheets.appendRow')
    async appendRow(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string; // e.g., "Sheet1!A1"
            values: any[][];
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.appendRow(
                    data.userEmail,
                    data.spreadsheetId,
                    data.range,
                    data.values
                ),
            'Failed to append row'
        );
    }

    @MessagePattern('sheets.updateRange')
    async updateRange(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
            values: any[][];
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.updateRange(
                    data.userEmail,
                    data.spreadsheetId,
                    data.range,
                    data.values
                ),
            'Failed to update range'
        );
    }

    @MessagePattern('sheets.clearRange')
    async clearRange(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.clearRange(
                    data.userEmail,
                    data.spreadsheetId,
                    data.range
                ),
            'Failed to clear range'
        );
    }

    @MessagePattern('google_sheets.create_table')
    async createTable(
        @Payload()
        {
            userEmail,
            spreadsheetId,
            sheetName,
            headers,
            rows
        }: {
            userEmail: string;
            spreadsheetId: string;
            sheetName: string;
            headers: string[];
            rows: any[][];
        }
    ) {
        return await this.googleSheetsTabService.createTable(
            userEmail,
            spreadsheetId,
            sheetName,
            headers,
            rows
        );
    }

    // ==================== ROW OPERATIONS ====================

    @MessagePattern('sheets.insertRows')
    async insertRows(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
            inheritFromBefore?: boolean;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.insertRows(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetId,
                    data.startIndex,
                    data.endIndex,
                    data.inheritFromBefore ?? false
                ),
            'Failed to insert rows'
        );
    }

    @MessagePattern('sheets.deleteRows')
    async deleteRows(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.deleteRows(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetId,
                    data.startIndex,
                    data.endIndex
                ),
            'Failed to delete rows'
        );
    }

    @MessagePattern('sheets.readRow')
    async readRow(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string; // e.g., "Sheet1!1:1"
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.readRow(
                    data.userEmail,
                    data.spreadsheetId,
                    data.range
                ),
            'Failed to read row'
        );
    }

    @MessagePattern('sheets.updateRow')
    async updateRow(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string; // e.g., "Sheet1!1:1"
            values: any[][];
        }
    ) {
        return this.googleSheetsDataService.updateRow(
            data.userEmail,
            data.spreadsheetId,
            data.range,
            data.values
        );
    }

    // ==================== COLUMN OPERATIONS ====================

    @MessagePattern('sheets.insertColumns')
    async insertColumns(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
            inheritFromBefore?: boolean;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.insertColumns(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetId,
                    data.startIndex,
                    data.endIndex,
                    data.inheritFromBefore ?? false
                ),
            'Failed to insert columns'
        );
    }

    @MessagePattern('sheets.deleteColumns')
    async deleteColumns(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.deleteColumns(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetId,
                    data.startIndex,
                    data.endIndex
                ),
            'Failed to delete columns'
        );
    }

    @MessagePattern('sheets.readColumn')
    async readColumn(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string; // e.g., "Sheet1!A:A"
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.readColumn(
                    data.userEmail,
                    data.spreadsheetId,
                    data.range
                ),
            'Failed to read column'
        );
    }

    @MessagePattern('sheets.updateColumn')
    async updateColumn(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string; // e.g., "Sheet1!A:A"
            values: any[][];
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.updateColumn(
                    data.userEmail,
                    data.spreadsheetId,
                    data.range,
                    data.values
                ),
            'Failed to update column'
        );
    }

    // ==================== SHEET OPERATIONS ====================

    @MessagePattern('sheets.getSheetId')
    async getSheetId(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetName: string;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.getSheetId(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetName
                ),
            'Failed to get sheet ID'
        );
    }

    @MessagePattern('sheets.deleteSheet')
    async deleteSheet(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.deleteSheet(
                    data.userEmail,
                    data.spreadsheetId,
                    data.sheetId
                ),
            'Failed to delete sheet'
        );
    }

    // ==================== BATCH OPERATIONS ====================

    @MessagePattern('sheets.batchUpdate')
    async batchUpdate(
        @Payload()
        data: {
            userEmail: string;
            spreadsheetId: string;
            requests: any[];
        }
    ) {
        return handleRequest(
            () =>
                this.googleSheetsDataService.batchUpdate(
                    data.userEmail,
                    data.spreadsheetId,
                    data.requests
                ),
            'Failed to perform batch update'
        );
    }
}
