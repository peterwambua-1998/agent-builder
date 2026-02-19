export class PushProductsDto {
    productIds: string[];
    platforms: string[];
    variantSelections?: {
        [productId: string]: string[]; // Array of variant IDs to push for each product
    };
}

export class PushProductsResponseDto {
    results: PushResult[];
    summary: {
        totalProducts: number;
        totalVariants: number;
        successfulPushes: number;
        failedPushes: number;
    };
}

export class PushResult {
    productId: string;
    productName: string;
    platform: string;
    status: 'success' | 'failed';
    variantsPushed?: number;
    message?: string;
    error?: string;
}
