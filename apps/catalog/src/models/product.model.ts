import {
    Column,
    Model,
    Table,
    DataType,
    HasMany,
    BelongsToMany,
    AllowNull
} from 'sequelize-typescript';
import { ProductVariant } from './product-variant.model';
import { ProductImage } from './product-image.model';
import { Category } from './category.model';
import { ProductCategory } from './product-category.model';
import { ProductSlot } from './product-slot.model';

@Table
export class Product extends Model<Product> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column(DataType.UUID)
    declare userId: string;

    @Column(DataType.UUID)
    declare projectId: string;

    @Column
    declare productCode: string;

    @Column
    declare name: string;

    @Column
    declare slug: string;

    @Column(DataType.TEXT)
    declare description: string;

    @Column(DataType.TEXT)
    declare shortDescription: string;

    @Column
    declare brand: string;

    @Column(DataType.DECIMAL)
    declare basePrice: number;

    @Column(DataType.DECIMAL)
    declare discountPrice: number;

    @Column(DataType.DECIMAL)
    declare weight: number;

    @Column
    declare weightUnit: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare dimensions: Record<string, any> | null;

    @Column
    declare productType: string;

    @Column
    declare status: string;

    @Column
    declare seoTitle: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare metaDescription: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare isBookable: boolean;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare slotDuration: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare waitingTime: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare restrictToWorkingHours: boolean;

    @Column({
        type: DataType.ENUM('APPOINTMENT', 'RENTAL', 'EVENT'),
        allowNull: true
    })
    declare bookingType: 'APPOINTMENT' | 'RENTAL' | 'EVENT' | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare leadTimeMinutes: number | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare maxAdvanceDays: number | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare capacity: number | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare bufferBeforeMinutes: number | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare bufferAfterMinutes: number | null;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare cancellationPolicy: {
        allowed: boolean;
        cutoffMinutes: number;
        feePercent: number;
    } | null;

    @Column({
        type: DataType.ENUM('ON_SITE', 'CUSTOMER_SITE', 'ONLINE'),
        allowNull: true
    })
    declare locationType: 'ON_SITE' | 'CUSTOMER_SITE' | 'ONLINE' | null;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare timezone: string | null;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare requiresDeposit: boolean;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0,
        comment: '0 means unlimited downloads'
    })
    declare downloadLimit: number;

    @Column({
        type: DataType.ENUM,
        values: ['pending', 'embedded', 'failed'],
        allowNull: true,
        defaultValue: 'pending'
    })
    declare embeddingStatus: 'pending' | 'embedded' | 'failed' | null;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare lastEmbeddedAt: Date | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        defaultValue: 1
    })
    declare embeddingVersion: number | null;

    @HasMany(() => ProductVariant)
    declare ProductVariants: ProductVariant[];

    @HasMany(() => ProductImage)
    declare ProductImages: ProductImage[];

    @HasMany(() => ProductSlot)
    declare ProductSlots: ProductSlot[];

    @BelongsToMany(() => Category, () => ProductCategory)
    declare Categories: Category[];
}

