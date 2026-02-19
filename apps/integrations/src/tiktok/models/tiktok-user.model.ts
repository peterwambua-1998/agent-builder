import {
    Model,
    Column,
    PrimaryKey,
    Default,
    DataType,
    Table
} from 'sequelize-typescript';
import { Col } from 'sequelize/types/utils';

@Table({
    tableName: 'tiktok_users',
    indexes: [
        {
            unique: true,
            fields: ['userId', 'tiktokOpenId']
        }
    ]
})
export class TikTokUser extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare accessToken: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare displayName: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare avatarUrl: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare tiktokOpenId: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare refreshToken: string;

    @Column({
        type: DataType.BIGINT, // store as ms timestamp
        allowNull: false
    })
    declare accessTokenExpiry: number;

    @Column({
        type: DataType.BIGINT, // store as ms timestamp
        allowNull: true
    })
    declare refreshTokenExpiry: number;
}
