import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    CreatedAt
} from 'sequelize-typescript';
import { PurchaseOrder } from './purchase-order.entity';

export enum ApprovalStatus {
    PENDING = 'Pending',
    APPROVED = 'Approved',
    REJECTED = 'Rejected'
}

@Table({
    tableName: 'po_approval_workflow',
    timestamps: true
})
export class POApprovalWorkflow extends Model<POApprovalWorkflow> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
    })
    declare id: string;

    @ForeignKey(() => PurchaseOrder)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare po_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare approver_id: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    declare approval_level: number;

    @Column({
        type: DataType.ENUM(...Object.values(ApprovalStatus)),
        defaultValue: ApprovalStatus.PENDING
    })
    declare status: ApprovalStatus;

    @Column({
        type: DataType.TEXT
    })
    declare comments: string;

    @Column({
        type: DataType.DATE
    })
    declare action_date: Date;

    @CreatedAt
    declare created_at: Date;

    @BelongsTo(() => PurchaseOrder)
    declare purchase_order: PurchaseOrder;
}
