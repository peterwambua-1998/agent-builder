import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    CreatedAt
} from 'sequelize-typescript';
import { POReceipt } from './po-receipt.entity';
import { POItem } from '../../purchase-orders/entities/po-item.entity';

@Table({
    tableName: 'po_receipt_items',
    timestamps: true
})
export class POReceiptItem extends Model<POReceiptItem> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
    })
    declare id: string;

    @ForeignKey(() => POReceipt)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    receipt_id: string;

    @ForeignKey(() => POItem)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    po_item_id: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    quantity_received: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    quantity_rejected: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    rejection_reason: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    lot_number: string;

    @Column({
        type: DataType.DATEONLY,
        allowNull: true
    })
    expiry_date: Date;

    @CreatedAt
    created_at: Date;

    @BelongsTo(() => POReceipt)
    receipt: POReceipt;

    @BelongsTo(() => POItem)
    po_item: POItem;
}
