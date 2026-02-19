import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscription } from './subscription.model';
import { PlanFeature } from '../../plan-features/models/plan-feature.model';

@Table({
    tableName: 'subscription_overrides',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['subscription_id', 'feature_id']
        }
    ]
})
export class SubscriptionOverride extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @ForeignKey(() => Subscription)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    subscription_id: number;

    @ForeignKey(() => PlanFeature)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    feature_id: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    numeric_value: number;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: true
    })
    boolean_value: boolean;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    text_value: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    override_reason: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    valid_until: Date;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    created_by: string;

    @BelongsTo(() => Subscription)
    subscription: Subscription;

    @BelongsTo(() => PlanFeature)
    feature: PlanFeature;
}
