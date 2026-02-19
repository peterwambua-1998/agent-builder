import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';

@Table({
    tableName: 'platform_credentials',
    timestamps: true
})
export class PlatformCredential extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare platform: string;

    @Column(DataType.STRING)
    declare storeUrl: string;

    @Column(DataType.TEXT)
    declare apiKey: string;

    @Column(DataType.TEXT)
    declare apiSecret: string;

    @Column(DataType.TEXT)
    declare accessToken: string;

    @Column(DataType.TEXT)
    declare refreshToken: string;

    @Column(DataType.DATE)
    declare expiresAt: Date;

    @Column(DataType.JSONB)
    declare additionalConfig: any;

    @Column(DataType.BOOLEAN)
    declare isActive: boolean;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
