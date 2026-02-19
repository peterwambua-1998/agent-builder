import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { SubscriptionPlan } from '../../subscription-plans/models/subscription-plan.model';
import { PlanFeature } from './plan-feature.model';

@Table({
    tableName: 'plan_feature_values',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['plan_id', 'feature_id']
        }
    ]
})
export class PlanFeatureValue extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;

    @ForeignKey(() => SubscriptionPlan)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    plan_id: number;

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

    @BelongsTo(() => SubscriptionPlan)
    plan: SubscriptionPlan;

    @BelongsTo(() => PlanFeature)
    feature: PlanFeature;
}
