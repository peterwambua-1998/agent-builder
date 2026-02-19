import {
    Table,
    Column,
    Model,
    DataType,
    HasMany,
    CreatedAt,
    UpdatedAt,
    AllowNull
} from 'sequelize-typescript';
import { ProductSupplier } from './product-supplier.entity';
import { PurchaseOrder } from '../../purchase-orders/entities/purchase-order.entity';

@Table({
    tableName: 'suppliers',
    timestamps: true
})
export class Supplier extends Model<Supplier> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4 // Auto-generate UUIDs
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
        type: DataType.STRING(255),
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false,
        unique: true
    })
    declare supplier_code: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare contact_person?: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    declare phone?: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare email?: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare address?: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    declare tax_id?: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    declare payment_terms?: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare lead_time?: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0.0
    })
    declare minimum_order_value: number;

    @Column({
        type: DataType.DECIMAL(3, 2),
        allowNull: true
    })
    declare performance_rating?: number;
    @Column({
        type: DataType.INTEGER,
        defaultValue: 0,
        allowNull: true
    })
    declare purchase_order_count: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare is_active: boolean;

    @CreatedAt
    declare created_at: Date;

    @UpdatedAt
    declare updated_at: Date;

    @HasMany(() => ProductSupplier)
    declare product_suppliers: ProductSupplier[];

    @HasMany(() => PurchaseOrder)
    declare purchase_orders: PurchaseOrder[];
}
