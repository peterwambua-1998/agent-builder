export class SyncOrdersDto {
    platforms: string[];
    startDate?: string;
    endDate?: string;
    status?: string[];
}

export interface OrderSyncResult {
    platform: string;
    status: 'success' | 'failed';
    ordersSynced: number;
    message?: string;
    error?: string;
}

export class SyncOrdersResponseDto {
    results: OrderSyncResult[];
    summary: {
        totalPlatforms: number;
        successfulSyncs: number;
        failedSyncs: number;
        totalOrdersSynced: number;
    };
}
