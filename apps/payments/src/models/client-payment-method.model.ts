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
    tableName: 'client_payment_methods',
    timestamps: true
})
export class ClientPaymentMethod extends Model {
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
    declare projectId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @ForeignKey(() => PaymentMethod)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare paymentMethodId: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare isDefault: boolean;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare accountNumber: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare accountName: string;

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare additionalInfo: any;

    @BelongsTo(() => PaymentMethod)
    declare paymentMethod: PaymentMethod;
}
