import {
    Table,
    Column,
    Model,
    DataType,
    HasMany,
    AllowNull
} from 'sequelize-typescript';
import { PlanFeatureValue } from '../../plan-features/models/plan-feature-value.model';
import { Subscription } from '../../subscriptions/models/subscription.model';

@Table({
    tableName: 'subscription_plans',
    timestamps: true
})
export class SubscriptionPlan extends Model {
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

    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        unique: true
    })
    name: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    description: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    is_active: boolean;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    price_monthly: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    price_annual: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 14
    })
    trial_days: number;

    @HasMany(() => PlanFeatureValue)
    feature_values: PlanFeatureValue[];

    @HasMany(() => Subscription)
    subscriptions: Subscription[];
}
