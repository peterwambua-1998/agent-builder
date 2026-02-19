import {
    Model,
    Column,
    PrimaryKey,
    Default,
    DataType,
    Table
} from 'sequelize-typescript';
import {
    AccountInfo,
    OutlookUserAttributes,
    OutlookUserCreationAttributes
} from '../dto/createOutlook.dto';

@Table({
    tableName: 'outlook_users',
    indexes: [
        {
            unique: true,
            fields: ['email', 'userId']
        }
    ]
})
export class OutlookUser extends Model<
    OutlookUserAttributes,
    OutlookUserCreationAttributes
> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare email: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare fullName: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare accessToken: string;

    @Column({ type: DataType.JSON, allowNull: true })
    accountInfo!: AccountInfo;
}
