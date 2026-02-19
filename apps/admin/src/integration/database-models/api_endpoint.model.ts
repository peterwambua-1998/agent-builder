import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    AllowNull,
    ForeignKey,
    BelongsTo,
    Unique,
    Default
} from 'sequelize-typescript';
import { ExternalApi } from './external_api.model';

@Table({
    tableName: 'api_endpoints'
})
export class ApiEndpoint extends Model<ApiEndpoint> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => ExternalApi)
    @AllowNull(false)
    @Column({ field: 'api_id', type: DataType.UUID })
    declare apiId: string;

    @BelongsTo(() => ExternalApi, {
        onDelete: 'CASCADE'
    })
    declare externalApi: ExternalApi;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(255),
        field: 'endpoint_path'
    })
    declare endpointPath: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(10)
    })
    declare method: string; // Could optionally use ENUM('GET', 'POST', ...)

    @AllowNull(true)
    @Column(DataType.TEXT)
    declare description: string;

    @AllowNull(true)
    @Column(DataType.JSON)
    declare requestSchema: Record<string, any>;

    @AllowNull(true)
    @Column(DataType.JSON)
    declare responseSchema: Record<string, any>;

    @AllowNull(true)
    @Column(DataType.INTEGER)
    declare rateLimit: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true,
        field: 'requires_auth'
    })
    declare requiresAuth: boolean;

    @Unique('unique_endpoint')
    @Column({
        type: DataType.STRING(255),
        field: 'endpoint_path'
    })
    declare uniquePath: string;

    @Unique('unique_endpoint')
    @Column({
        type: DataType.STRING(10)
    })
    declare uniqueMethod: string;
}
