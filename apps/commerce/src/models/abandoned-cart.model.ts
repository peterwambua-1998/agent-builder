import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    Index
} from 'sequelize-typescript';
import { Customer } from './customer.model';

@Table({
    tableName: 'abandoned_carts',
    timestamps: true
})
export class AbandonedCart extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare projectId: string;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare platform: string;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: false,
        unique: true
    })
    declare platformCartId: string;

    @ForeignKey(() => Customer)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare customerId: string;

    @BelongsTo(() => Customer)
    declare customer: Customer;

    @Index
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare email: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare customerFirstName: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare customerLastName: string;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
    })
    declare subtotal: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
    })
    declare tax: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
    })
    declare total: number;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        defaultValue: 'USD'
    })
    declare currency: string;

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare items: Array<{
        productId: number;
        variantId?: number;
        title: string;
        variantTitle?: string;
        sku?: string;
        quantity: number;
        price: number;
        total: number;
    }>;

    @Index
    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare createdAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare updatedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare abandonedAt: Date;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare recoveryUrl: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare completedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare lastRecoveryAttempt: Date;

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare shippingAddress: {
        firstName?: string;
        lastName?: string;
        address1?: string;
        address2?: string;
        city?: string;
        province?: string;
        country?: string;
        zip?: string;
        phone?: string;
    };

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare note: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare referringSite: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare landingSite: string;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        defaultValue: 'abandoned'
    })
    declare status: 'abandoned' | 'recovered' | 'expired';

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 0
    })
    declare recoveryAttempts: number;
}
