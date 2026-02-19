import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default
} from 'sequelize-typescript';
import {
    GoogleUserAttributes,
    GoogleUserCreationAttributes
} from './dto/createGoogleUser.dto';

@Table({
    tableName: 'google_users',
    indexes: [
        {
            unique: true,
            fields: ['email', 'userId', 'serviceName']
        }
    ]
})
export class GoogleUser extends Model<
    GoogleUserAttributes,
    GoogleUserCreationAttributes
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
    declare fullName: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare accessToken: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare refreshToken: string;

    // google service such as gmail, youtube, etc.
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare serviceName: string; // e.g. "gmail", "youtube"

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare accesstokenExpiresAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare refreshtokenExpiresAt: Date;
}
