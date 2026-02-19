import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany,
    CreatedAt,
    AllowNull
} from 'sequelize-typescript';
import { PurchaseOrder } from '../../purchase-orders/entities/purchase-order.entity';
import { POReceiptItem } from './po-receipt-item.entity';

export enum ReceiptStatus {
    IN_PROGRESS = 'In Progress',
    COMPLETED = 'Completed'
}

@Table({
    tableName: 'po_receipts',
    timestamps: true
})
export class POReceipt extends Model<POReceipt> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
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

    @ForeignKey(() => PurchaseOrder)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    po_id: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false,
        unique: true
    })
    receipt_number: string;

    @Column({
        type: DataType.DATEONLY,
        defaultValue: DataType.NOW
    })
    receipt_date: Date;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    received_by: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    location_id: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    notes: string;

    @Column({
        type: DataType.ENUM(...Object.values(ReceiptStatus)),
        defaultValue: ReceiptStatus.COMPLETED
    })
    status: ReceiptStatus;

    @CreatedAt
    created_at: Date;

    @BelongsTo(() => PurchaseOrder)
    purchase_order: PurchaseOrder;

    @HasMany(() => POReceiptItem)
    items: POReceiptItem[];
}
