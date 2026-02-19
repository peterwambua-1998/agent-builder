import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    Default,
    AllowNull,
    Unique
} from 'sequelize-typescript';

export enum ApiCategory {
    WORKFLOW = 'workflow',
    AI_KB = 'ai_kb',
    BOTH = 'both'
}

export enum AuthMethod {
    APIKEY = 'apikey',
    OAUTH2 = 'oauth2',
    WEBHOOK = 'webhook',
    BASIC_AUTH = 'basic_auth',
    CUSTOM = 'custom'
}

@Table({
    tableName: 'external_apis'
})
export class ExternalApi extends Model<ExternalApi> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(100)
    })
    declare name: string;

    @AllowNull(false)
    @Unique
    @Column({
        type: DataType.STRING(100)
    })
    declare slug: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    declare icon_url: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(100)
    })
    declare provider: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    declare description: string;

    @AllowNull(false)
    @Column({
        type: DataType.ENUM(...Object.values(ApiCategory))
    })
    declare category: ApiCategory;

    @AllowNull(true)
    @Column({
        type: DataType.STRING(500)
    })
    declare base_url: string;

    @Default(AuthMethod.OAUTH2)
    @Column({
        type: DataType.ENUM(...Object.values(AuthMethod))
    })
    declare auth_method: AuthMethod;

    @AllowNull(true)
    @Column({
        type: DataType.STRING(255)
    })
    declare documentation_url: string;

    @AllowNull(true)
    @Column(DataType.JSON)
    declare config: Record<string, any>;

    @Default(true)
    @Column(DataType.BOOLEAN)
    declare is_active: boolean;
}
