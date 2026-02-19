import {
    Table,
    Column,
    Model,
    DataType,
    BelongsTo,
    ForeignKey,
    HasMany,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { PosSystem } from './pos-system.model';
import { PosProductMapping } from './pos-product-mapping.model';
import { PosOrderSync } from './pos-order-sync.model';
import { PosInventorySync } from './pos-inventory-sync.model';
import { PosSyncTask } from './pos-sync-task.model';

@Table({
    tableName: 'subscriber_pos_configs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
})
export class SubscriberPosConfig extends Model<SubscriberPosConfig> {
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

    @ForeignKey(() => PosSystem)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        references: {
            model: 'pos_systems',
            key: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    })
    declare pos_system_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare subscriber_id: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare store_id: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare api_key: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare api_secret: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare api_url: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare webhook_url: string;

    @Column({
        type: DataType.STRING(20),
        defaultValue: 'hourly'
    })
    declare sync_frequency: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare sync_inventory: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare sync_orders: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare sync_customers: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare sync_products: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare last_sync_at: Date;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare is_active: boolean;

    @CreatedAt
    declare created_at: Date;

    @UpdatedAt
    declare updated_at: Date;

    @BelongsTo(() => PosSystem)
    declare pos_system: PosSystem;

    @HasMany(() => PosProductMapping, {
        foreignKey: 'subscriber_pos_config_id',
        onDelete: 'CASCADE'
    })
    declare product_mappings: PosProductMapping[];

    @HasMany(() => PosOrderSync, {
        foreignKey: 'subscriber_pos_config_id',
        onDelete: 'CASCADE'
    })
    declare order_syncs: PosOrderSync[];

    @HasMany(() => PosInventorySync, {
        foreignKey: 'subscriber_pos_config_id',
        onDelete: 'CASCADE'
    })
    declare inventory_syncs: PosInventorySync[];

    @HasMany(() => PosSyncTask, {
        foreignKey: 'subscriber_pos_config_id',
        onDelete: 'CASCADE'
    })
    declare sync_tasks: PosSyncTask[];
}
