import {
    Table,
    Column,
    Model,
    DataType,
    BelongsTo,
    PrimaryKey,
    Default,
    ForeignKey
} from 'sequelize-typescript';
import { Order } from '../../order/models/order.model';
import { Client } from '../../clients/clients.model';

@Table({
    tableName: 'invoices',
    timestamps: true
})
export class Invoice extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    // Standalone projectId - no relationship, managed by catalog microservice
    @Column({
        type: DataType.UUID,
        allowNull: false, // Consider making this required
        comment: 'Reference to project in catalog microservice'
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        unique: true
    })
    declare invoiceNumber: string;

    @ForeignKey(() => Order)
    @Column(DataType.UUID)
    declare orderId: string;

    @ForeignKey(() => Client)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare clientId: string;

    @Column({
        type: DataType.DATE,
        defaultValue: DataType.NOW
    })
    declare invoiceDate: Date;

    @Column(DataType.DATE)
    declare dueDate: Date;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare subtotal: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare taxAmount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare shippingAmount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare discountAmount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare totalAmount: number;

    @Column({
        type: DataType.STRING,
        defaultValue: 'Unpaid'
    })
    declare paymentStatus: string;

    @Column(DataType.TEXT)
    declare notes: string;

    @BelongsTo(() => Order)
    declare order: Order;

    @BelongsTo(() => Client)
    declare client: Client;
}
