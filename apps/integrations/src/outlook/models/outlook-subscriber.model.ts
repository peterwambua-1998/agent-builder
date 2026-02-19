import {
    Model,
    Column,
    PrimaryKey,
    Default,
    DataType,
    Table
} from 'sequelize-typescript';

/**
 * Stores Outlook webhook subscription info for a user.
 */
@Table({ tableName: 'outlook_subscribers' })
export class OutlookSubscriber extends Model<OutlookSubscriber> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare email: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare userId: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare subscriptionId: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare expiration: string;
}
