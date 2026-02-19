import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from './subscriber.model';

@Table({
    tableName: 'subscriber_notification_preferences',
    timestamps: true
})
export class SubscriberNotificationPreference extends Model {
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

    @ForeignKey(() => Subscriber)
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        unique: true
    })
    subscriber_id: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    email_notifications: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    app_notifications: boolean;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    notification_settings: object;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;
}
