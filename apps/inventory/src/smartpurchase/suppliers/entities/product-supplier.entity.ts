import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    CreatedAt,
    UpdatedAt,
    AllowNull,
    Unique
} from 'sequelize-typescript';
import { Supplier } from './supplier.entity';

@Table({
    tableName: 'product_suppliers',
    timestamps: true
})
export class ProductSupplier extends Model<ProductSupplier> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4 // generate UUID automatically
    })
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    product_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    variant_id: string;

    @ForeignKey(() => Supplier)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    supplier_id: string;

    // Auto-generated unique supplier code
    @Unique
    @AllowNull(false)
    @Column({
        type: DataType.STRING(50),
        comment: 'Auto-generated unique supplier code'
    })
    supplier_code: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    supplier_product_code?: string;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    cost_price: number;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    currency_id?: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        defaultValue: 1
    })
    moq?: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    is_primary?: boolean;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    lead_time?: number;

    @Column({
        type: DataType.DATEONLY,
        allowNull: true
    })
    last_purchase_date?: Date;

    @CreatedAt
    created_at: Date;

    @UpdatedAt
    updated_at: Date;

    @BelongsTo(() => Supplier)
    supplier: Supplier;
}
