export interface SyncInventoryDto {
    platforms: string[];
    startDate?: string;
    endDate?: string;
}

export interface InventorySyncResult {
    platform: string;
    status: 'success' | 'failed';
    productsSynced: number;
    message?: string;
    error?: string;
}

export interface SyncInventoryResponseDto {
    results: InventorySyncResult[];
    summary: {
        totalPlatforms: number;
        successfulSyncs: number;
        failedSyncs: number;
        totalProductsSynced: number;
    };
}
