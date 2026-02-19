import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    ForeignKey,
    BelongsTo,
    AllowNull,
    Default
} from 'sequelize-typescript';
import { ExternalApi } from './external_api.model';

@Table({
    tableName: 'api_permissions'
})
export class ApiPermission extends Model<ApiPermission> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => ExternalApi)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        field: 'api_id'
    })
    declare apiId: string;

    @BelongsTo(() => ExternalApi, {
        onDelete: 'CASCADE'
    })
    declare externalApi: ExternalApi;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(100)
    })
    declare code: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(255)
    })
    declare label: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    declare description: string;

    @AllowNull(true)
    @Column({
        type: DataType.STRING(255),
        field: 'oauth_scope',
        unique: true
    })
    declare oauthScope: string;

    @Default(false)
    @Column({
        type: DataType.BOOLEAN,
        field: 'required_for_endpoints'
    })
    declare requiredForEndpoints: boolean;

    @Default(false)
    @Column({
        type: DataType.BOOLEAN,
        field: 'is_required'
    })
    declare isRequired: boolean;
}
