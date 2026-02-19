import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    ForeignKey,
    BelongsTo,
    Default,
    AllowNull
} from 'sequelize-typescript';
import { ExternalApi } from './external_api.model';

@Table({
    tableName: 'api_credentials'
})
export class ApiCredential extends Model<ApiCredential> {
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
        type: DataType.STRING(100),
        field: 'credential_name',
        unique: true
    })
    declare credentialName: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(50),
        field: 'credential_type'
    })
    declare credentialType: string;

    @AllowNull(false)
    @Column({
        type: DataType.TEXT,
        field: 'credential_value'
    })
    declare credentialValue: string;

    @Default(true)
    @Column({
        type: DataType.BOOLEAN,
        field: 'is_active'
    })
    declare isActive: boolean;

    @AllowNull(true)
    @Column({
        type: DataType.DATE,
        field: 'expires_at'
    })
    declare expiresAt: Date;
}
