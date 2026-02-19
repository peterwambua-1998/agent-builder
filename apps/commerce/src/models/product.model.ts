import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    CreatedAt,
    UpdatedAt,
    HasMany
} from 'sequelize-typescript';
import { ProductVariant } from './product-variant.model';
import { ProductImage } from './product-image.model';

export interface PlatformIds {
    woocommerce?: string;
    shopify?: string;
    bigcommerce?: string;
    magento?: string;
    facebook?: string;
    tiktok?: string;
    whatsapp?: string;
    prestashop?: string;
    opencart?: string;
    wix?: string;
    squarespace?: string;
    [key: string]: string | undefined;
}

export interface PlatformData {
    woocommerce?: {
        id: string;
        [key: string]: any;
    };
    shopify?: {
        id: string;
        [key: string]: any;
    };
    bigcommerce?: {
        id: string;
        type?: string;
        weight?: number;
        [key: string]: any;
    };
    magento?: {
        id: string;
        type_id?: string;
        attribute_set_id?: number;
        [key: string]: any;
    };
    facebook?: {
        id: string;
        condition?: string;
        brand?: string;
        [key: string]: any;
    };
    tiktok?: {
        id: string;
        product_id?: string;
        [key: string]: any;
    };
    whatsapp?: {
        id: string;
        [key: string]: any;
    };
    prestashop?: {
        id: string;
        id_category_default?: string;
        [key: string]: any;
    };
    opencart?: {
        id: string;
        model?: string;
        [key: string]: any;
    };
    wix?: {
        id: string;
        productType?: string;
        [key: string]: any;
    };
    squarespace?: {
        id: string;
        type?: string;
        [key: string]: any;
    };
    [key: string]: any;
}

export interface ProductAttributes {
    [key: string]: any;
}

export interface ProductWithRelations extends Product {
    variants: ProductVariant[];
    images: ProductImage[];
}

@Table({
    tableName: 'products',
    timestamps: true
})
export class Product extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column(DataType.STRING)
    declare sku: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    platform: string;

    @Column(DataType.TEXT)
    declare description: string;

    @Column(DataType.DECIMAL(10, 2))
    declare price: number;

    @Column(DataType.DECIMAL(10, 2))
    declare regularPrice: number;

    @Column(DataType.DECIMAL(10, 2))
    declare salePrice: number;

    @Column(DataType.DECIMAL(10, 2))
    declare compareAtPrice: number;

    @Column(DataType.DECIMAL(10, 2))
    declare cost: number;

    @Column(DataType.INTEGER)
    declare stockQuantity: number;

    @Column(DataType.INTEGER)
    declare stock: number;

    @Column(DataType.INTEGER)
    declare lowStockThreshold: number;

    @Column(DataType.STRING)
    declare status: string;

    @Column(DataType.ARRAY(DataType.STRING))
    declare categories: string[];

    @Column(DataType.ARRAY(DataType.STRING))
    declare tags: string[];

    @Column(DataType.STRING)
    declare weight: string;

    @Column(DataType.JSONB)
    declare dimensions: {
        length?: number;
        width?: number;
        height?: number;
        unit?: string;
    };

    @Column(DataType.ARRAY(DataType.STRING))
    declare imagesArray: string[];

    @Column(DataType.JSONB)
    declare platformIds: PlatformIds;

    @Column(DataType.JSONB)
    declare platformData: PlatformData;

    @Column(DataType.JSONB)
    declare attributes: ProductAttributes;

    @Column(DataType.DATE)
    declare lastSyncAt: Date;

    @HasMany(() => ProductVariant)
    declare variants: ProductVariant[];

    @HasMany(() => ProductImage)
    declare images: ProductImage[];

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}

export function getPlatformId(
    product: Product,
    platform: string
): string | undefined {
    return product.platformIds?.[platform];
}

export function setPlatformId(
    product: Product,
    platform: string,
    id: string
): void {
    if (!product.platformIds) {
        product.platformIds = {};
    }
    product.platformIds[platform] = id;
}

export function getPlatformData(product: Product, platform: string): any {
    return product.platformData?.[platform];
}

export function setPlatformData(
    product: Product,
    platform: string,
    data: any
): void {
    if (!product.platformData) {
        product.platformData = {};
    }
    product.platformData[platform] = data;
}
