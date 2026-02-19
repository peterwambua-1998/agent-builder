import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table
export class LowStockAlert extends Model {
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
    declare variantId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare threshold: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare active: boolean;

    @Column
    declare notification_email: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare notification_sent: boolean;

    @Column(DataType.DATE)
    declare last_notification_at: Date;

    declare project?: any;
    declare variant?: any;
}
