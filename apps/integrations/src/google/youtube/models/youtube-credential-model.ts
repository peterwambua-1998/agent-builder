import {
    Column,
    DataType,
    Default,
    DefaultScope,
    Model,
    PrimaryKey,
    Table
} from 'sequelize-typescript';

@DefaultScope(() => ({
    attributes: {
        exclude: ['clientSecret', 'accessToken', 'refreshToken', 'clientId'],
        indexes: [
            {
                unique: true,
                fields: ['email', 'userId']
            }
        ]
    }
}))
@Table({ tableName: 'youtube_credentials' })
export class YoutubeCredential extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare userId: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare email: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare clientId: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare clientSecret: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare accessToken: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare refreshToken: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare accesstokenExpiresAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare refreshtokenExpiresAt: Date;
}
