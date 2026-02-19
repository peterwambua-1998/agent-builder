import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { PaymentMethod } from './payment-method.model';

@Table({
    tableName: 'payments',
    timestamps: true,
    indexes: [
        {
            fields: ['transactionId']
        }
    ]
})
export class Payment extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare invoiceId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare clientId: string;

    @ForeignKey(() => PaymentMethod)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare paymentMethodId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare paymentMethod: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare referenceNumber: string;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare amount: number;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare transactionReference: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare paymentDate: Date;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare status: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare notes: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare transactionId: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare transactionTime: Date;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare customerName: string;

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare metadata: any;

    @BelongsTo(() => PaymentMethod)
    declare paymentMethodEntity: PaymentMethod;
}
