import {
    Table,
    Column,
    Model,
    DataType,
    HasMany,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { SubscriberPosConfig } from './subscriber-pos-config.model';

@Table({
    tableName: 'pos_systems',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
})
export class PosSystem extends Model<PosSystem> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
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

    @Column({
        type: DataType.STRING(100),
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare vendor: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    declare api_version: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare logo_url: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare is_active: boolean;

    @CreatedAt
    declare created_at: Date;

    @UpdatedAt
    declare updated_at: Date;

    @HasMany(() => SubscriberPosConfig, {
        foreignKey: 'pos_system_id',
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    })
    declare subscriber_configs: SubscriberPosConfig[];
}
