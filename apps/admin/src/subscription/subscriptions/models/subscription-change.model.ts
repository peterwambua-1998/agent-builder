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
import { SubscriptionPlan } from '../../subscription-plans/models/subscription-plan.model';

@Table({
    tableName: 'subscription_changes',
    timestamps: true
})
export class SubscriptionChange extends Model {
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

    @ForeignKey(() => SubscriptionPlan)
    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    previous_plan_id: number;

    @ForeignKey(() => SubscriptionPlan)
    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    new_plan_id: number;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    change_type: string; // upgrade, downgrade, cancel, reactivate

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    change_date: Date;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    effective_date: Date;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: true
    })
    prorated_amount: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    change_reason: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    performed_by: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    notes: string;

    @BelongsTo(() => Subscription)
    subscription: Subscription;

    @BelongsTo(() => SubscriptionPlan, { foreignKey: 'previous_plan_id' })
    previous_plan: SubscriptionPlan;

    @BelongsTo(() => SubscriptionPlan, { foreignKey: 'new_plan_id' })
    new_plan: SubscriptionPlan;
}
