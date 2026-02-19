import {
    Column,
    Model,
    Table,
    DataType,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';

@Table({
    tableName: 'payment_methods',
    timestamps: true
})
export class PaymentMethod extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare code: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare logoUrl: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare isDigital: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare requiresConfirmation: boolean;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare confirmationMessageTemplate: string;

    @Column({
        type: DataType.DECIMAL(5, 2),
        allowNull: true
    })
    declare processingFeePercentage: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: true
    })
    declare processingFeeFixed: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare isActive: boolean;
}
