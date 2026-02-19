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
    tableName: 'subscriber_preferences',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['subscriber_id', 'preference_key']
        }
    ]
})
export class SubscriberPreference extends Model {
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
        allowNull: false
    })
    subscriber_id: number;

    @Column({
        type: DataType.STRING(100),
        allowNull: false
    })
    preference_key: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    preference_value: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    source: string;

    @Column({
        type: DataType.DECIMAL(3, 2),
        defaultValue: 1.0
    })
    confidence: number;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;
}
