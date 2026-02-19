import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany,
    CreatedAt,
    UpdatedAt,
    PrimaryKey,
    Default,
    AllowNull
} from 'sequelize-typescript';
import { Supplier } from '../../suppliers/entities/supplier.entity';
import { POItem } from './po-item.entity';
import { POApprovalWorkflow } from './po-approval-workflow.entity';

export enum POStatus {
    DRAFT = 'Draft',
    PENDING_APPROVAL = 'Pending Approval',
    APPROVED = 'Approved',
    SENT = 'Sent',
    PARTIALLY_RECEIVED = 'Partially Received',
    FULLY_RECEIVED = 'Fully Received',
    CANCELLED = 'Cancelled'
}

@Table({
    tableName: 'purchase_orders',
    timestamps: true
})
export class PurchaseOrder extends Model<PurchaseOrder> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({
        type: DataType.UUID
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
        type: DataType.STRING(50),
        allowNull: false,
        unique: true
    })
    declare po_number: string;

    @ForeignKey(() => Supplier)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare supplier_id: string;

    @Column({
        type: DataType.ENUM(...Object.values(POStatus)),
        defaultValue: POStatus.DRAFT
    })
    declare status: POStatus;

    @Column({
        type: DataType.DATEONLY,
        defaultValue: DataType.NOW
    })
    declare order_date: Date;

    @Column({
        type: DataType.DATEONLY
    })
    declare expected_delivery_date: Date;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare subtotal: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0.0
    })
    declare tax_amount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0.0
    })
    declare shipping_amount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0.0
    })
    declare discount_amount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare total_amount: number;

    @Column({
        type: DataType.UUID
    })
    declare currency_id: string;

    @Column({
        type: DataType.UUID
    })
    declare shipping_address_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare location_id: string;

    @Column({
        type: DataType.STRING(50)
    })
    declare payment_terms: string;

    @Column({
        type: DataType.TEXT
    })
    declare notes: string;

    @Column({
        type: DataType.UUID
    })
    declare created_by: string;

    @Column({
        type: DataType.UUID
    })
    declare approved_by: string;

    @Column({
        type: DataType.DATE
    })
    declare approval_date: Date;

    @CreatedAt
    declare created_at: Date;

    @UpdatedAt
    declare updated_at: Date;

    @BelongsTo(() => Supplier)
    declare supplier: Supplier;

    @HasMany(() => POItem)
    declare items: POItem[];

    @HasMany(() => POApprovalWorkflow)
    declare approvals: POApprovalWorkflow[];
}
