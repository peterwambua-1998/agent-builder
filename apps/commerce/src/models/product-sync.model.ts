import { Table, Column, Model, DataType, Index } from 'sequelize-typescript';

export interface ProductSyncAttributes {
    id?: string;
    userId: string;
    projectId: string;
    productId: string;
    platform:
        | 'shopify'
        | 'woocommerce'
        | 'bigcommerce'
        | 'magento'
        | 'tiktok'
        | 'facebook';
    status: 'synced' | 'not_synced' | 'failed' | 'pending';
    platformProductId?: string;
    lastSyncedAt?: Date;
    lastError?: string;
    variantCount?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

@Table({
    tableName: 'product_syncs',
    timestamps: true
})
export class ProductSync extends Model<ProductSyncAttributes> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare projectId: string;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare productId: string;

    @Index
    @Column({
        type: DataType.ENUM(
            'shopify',
            'woocommerce',
            'bigcommerce',
            'magento',
            'tiktok',
            'facebook'
        ),
        allowNull: false
    })
    declare platform: string;

    @Column({
        type: DataType.ENUM('synced', 'not_synced', 'failed', 'pending'),
        allowNull: false,
        defaultValue: 'not_synced'
    })
    declare status: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare platformProductId: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare lastSyncedAt: Date;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare lastError: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        defaultValue: 0
    })
    declare variantCount: number;
}
