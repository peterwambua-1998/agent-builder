import {
    IsString,
    IsOptional,
    IsNumber,
    IsArray,
    IsBoolean,
    IsUUID,
    ValidateNested,
    IsObject
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProductVariantDto {
    @IsOptional()
    @IsString()
    id?: string;

    @IsString()
    sku: string;

    @IsString()
    name: string;

    @IsOptional()
    @IsNumber()
    priceAdjustment?: number;

    @IsOptional()
    @IsNumber()
    lowStockThreshold?: number;

    @IsOptional()
    @IsNumber()
    weightAdjustment?: number;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;

    @IsOptional()
    @IsString()
    imageUrl?: string;

    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsArray()
    attributes?: any[];
}

export class CreateProductImageDto {
    @IsOptional()
    @IsString()
    id?: string;

    @IsString()
    imageUrl: string;

    @IsOptional()
    @IsString()
    altText?: string;

    @IsOptional()
    @IsUUID()
    variantId?: string;

    @IsOptional()
    @IsBoolean()
    isPrimary?: boolean;
}

export class CreateProductDto {
    @IsUUID()
    projectId: string;

    @IsString()
    productCode: string;

    @IsString()
    productName: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsString()
    shortDescription?: string;

    @IsOptional()
    @IsString()
    brand?: string;

    @IsNumber()
    basePrice: number;

    @IsOptional()
    @IsNumber()
    discountPrice?: number;

    @IsOptional()
    @IsNumber()
    weight?: number;

    @IsOptional()
    @IsString()
    weightUnit?: string;

    @IsOptional()
    @IsObject()
    dimensions?: Record<string, any>;

    @IsOptional()
    @IsString()
    productType?: string;

    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsString()
    seoTitle?: string;

    @IsOptional()
    @IsString()
    metaDescription?: string;

    @IsOptional()
    @IsBoolean()
    isBookable?: boolean;

    @IsOptional()
    @IsNumber()
    slotDuration?: number;

    @IsOptional()
    @IsNumber()
    waitingTime?: number;

    @IsOptional()
    @IsBoolean()
    restrictToWorkingHours?: boolean;

    @IsOptional()
    @IsString()
    bookingType?: 'APPOINTMENT' | 'RENTAL' | 'EVENT';

    @IsOptional()
    @IsNumber()
    leadTimeMinutes?: number;

    @IsOptional()
    @IsNumber()
    maxAdvanceDays?: number;

    @IsOptional()
    @IsNumber()
    capacity?: number;

    @IsOptional()
    @IsNumber()
    bufferBeforeMinutes?: number;

    @IsOptional()
    @IsNumber()
    bufferAfterMinutes?: number;

    @IsOptional()
    @IsObject()
    cancellationPolicy?: {
        allowed: boolean;
        cutoffMinutes: number;
        feePercent: number;
    };

    @IsOptional()
    @IsString()
    locationType?: 'ON_SITE' | 'CUSTOMER_SITE' | 'ONLINE';

    @IsOptional()
    @IsString()
    timezone?: string;

    @IsOptional()
    @IsBoolean()
    requiresDeposit?: boolean;

    @IsOptional()
    @IsNumber()
    downloadLimit?: number;

    @IsOptional()
    @IsArray()
    @IsUUID('4', { each: true })
    categories?: string[];

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductVariantDto)
    variants?: CreateProductVariantDto[];

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateProductImageDto)
    images?: CreateProductImageDto[];
}
