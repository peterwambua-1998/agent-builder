import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from '../../subscribers/models/subscriber.model';

@Table({
    tableName: 'subscriber_api_keys',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['subscriber_id', 'key_name']
        }
    ]
})
export class SubscriberApiKey extends Model {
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
    key_name: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        unique: true
    })
    api_key: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    scopes: object; // Array of allowed scopes

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    is_active: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    expires_at: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    last_used_at: Date;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;
}
