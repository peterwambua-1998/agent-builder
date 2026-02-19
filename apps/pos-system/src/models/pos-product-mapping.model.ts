import {
    Table,
    Column,
    Model,
    DataType,
    BelongsTo,
    ForeignKey,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { SubscriberPosConfig } from './subscriber-pos-config.model';

@Table({
    tableName: 'pos_product_mapping',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
})
export class PosProductMapping extends Model<PosProductMapping> {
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
    declare product_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare variant_id: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: false
    })
    declare pos_product_id: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare pos_sku: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare sync_inventory: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare sync_price: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare last_sync_at: Date;

    @CreatedAt
    declare created_at: Date;

    @UpdatedAt
    declare updated_at: Date;

    @BelongsTo(() => SubscriberPosConfig)
    declare subscriber_pos_config: SubscriberPosConfig;
}
