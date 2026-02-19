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
    tableName: 'pos_sync_tasks',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
})
export class PosSyncTask extends Model<PosSyncTask> {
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
        type: DataType.STRING(50),
        allowNull: false
    })
    declare task_type: string;

    @Column({
        type: DataType.STRING(20),
        defaultValue: 'Pending'
    })
    declare status: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare parameters: any;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare result_summary: any;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    declare items_processed: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    declare items_succeeded: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    declare items_failed: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare error_details: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare scheduled_at: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare started_at: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare completed_at: Date;

    @CreatedAt
    declare created_at: Date;

    @BelongsTo(() => SubscriberPosConfig)
    declare subscriber_pos_config: SubscriberPosConfig;
}
