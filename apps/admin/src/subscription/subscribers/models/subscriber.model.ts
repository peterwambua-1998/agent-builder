import {
    Table,
    Column,
    Model,
    DataType,
    HasMany,
    HasOne,
    AllowNull
} from 'sequelize-typescript';
import { Subscription } from '../../subscriptions/models/subscription.model';
import { SubscriberTeamMember } from '../../team-members/models/subscriber-team-member.model';
import { SubscriberApiKey } from '../../api-keys/models/subscriber-api-key.model';
import { SubscriberBilling } from './subscriber-billing.model';
import { SubscriberUsageMetric } from '../../usage-metrics/models/subscriber-usage-metric.model';
import { SubscriberNotificationPreference } from './subscriber-notification-preference.model';
import { SubscriberPreference } from './subscriber-preference.model';

@Table({
    tableName: 'subscribers',
    timestamps: true
})
export class Subscriber extends Model {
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
        allowNull: false
    })
    first_name: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: false
    })
    last_name: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        unique: true
    })
    email: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    phone_number: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    company_name: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    website: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    goals: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    last_login_at: Date;

    @HasMany(() => Subscription)
    subscriptions: Subscription[];

    @HasMany(() => SubscriberTeamMember)
    team_members: SubscriberTeamMember[];

    @HasMany(() => SubscriberApiKey)
    api_keys: SubscriberApiKey[];

    @HasOne(() => SubscriberBilling)
    billing: SubscriberBilling;

    @HasMany(() => SubscriberUsageMetric)
    usage_metrics: SubscriberUsageMetric[];

    @HasOne(() => SubscriberNotificationPreference)
    notification_preferences: SubscriberNotificationPreference;

    @HasMany(() => SubscriberPreference)
    preferences: SubscriberPreference[];
}
