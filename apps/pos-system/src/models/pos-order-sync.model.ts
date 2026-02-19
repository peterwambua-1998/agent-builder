import {
    Table,
    Column,
    Model,
    DataType,
    BelongsTo,
    ForeignKey,
    CreatedAt
} from 'sequelize-typescript';
import { SubscriberPosConfig } from './subscriber-pos-config.model';

@Table({
    tableName: 'pos_order_sync',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
})
export class PosOrderSync extends Model<PosOrderSync> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @ForeignKey(() => SubscriberPosConfig)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        references: {
            model: 'subscriber_pos_configs',
            key: 'id'
        },
        onDelete: 'CASCADE'
    })
    declare subscriber_pos_config_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare order_id: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: false
    })
    declare pos_order_id: string;

    @Column({
        type: DataType.STRING(20),
        allowNull: false
    })
    declare sync_direction: string;

    @Column({
        type: DataType.STRING(20),
        defaultValue: 'Pending'
    })
    declare sync_status: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare error_message: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare sync_data: any;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare synced_at: Date;

    @CreatedAt
    declare created_at: Date;

    @BelongsTo(() => SubscriberPosConfig)
    declare subscriber_pos_config: SubscriberPosConfig;
}
