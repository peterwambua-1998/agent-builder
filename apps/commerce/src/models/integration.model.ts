import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    CreatedAt,
    UpdatedAt,
    BelongsTo,
    ForeignKey
} from 'sequelize-typescript';
import { PlatformCredential } from './platform-credential.model';

@Table({
    tableName: 'integrations',
    timestamps: true
})
export class Integration extends Model {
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
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare platform: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column(DataType.STRING)
    declare storeUrl: string;

    @Column(DataType.STRING)
    declare status: string;

    @Column(DataType.BOOLEAN)
    declare isActive: boolean;

    @Column(DataType.DATE)
    declare lastSync: Date;

    @Column(DataType.JSONB)
    declare syncSettings: any;

    @Column(DataType.JSONB)
    declare metadata: any;

    // Foreign key to link to specific credential
    @ForeignKey(() => PlatformCredential)
    @Column(DataType.UUID)
    declare credentialId: string;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;

    // Changed from HasOne to BelongsTo for proper relationship
    @BelongsTo(() => PlatformCredential, {
        foreignKey: 'credentialId',
        constraints: true,
        onDelete: 'CASCADE'
    })
    declare credential?: PlatformCredential;
}

export interface CredentialsData {
    storeUrl?: string;
    apiKey?: string;
    apiSecret?: string;
    accessToken?: string;
    refreshToken?: string;
    storeHash?: string;
    catalogId?: string;
    phoneNumberId?: string;
    [key: string]: any;
}

export interface IntegrationWithCredentials extends Integration {
    credentials: CredentialsData;
}

export function mergeIntegrationWithCredentials(
    integration: Integration,
    credential: PlatformCredential | null
): IntegrationWithCredentials {
    const credentialsData: CredentialsData = {
        storeUrl: credential?.storeUrl,
        apiKey: credential?.apiKey,
        apiSecret: credential?.apiSecret,
        accessToken: credential?.accessToken,
        refreshToken: credential?.refreshToken,
        ...credential?.additionalConfig
    };

    return {
        ...integration.toJSON(),
        credentials: credentialsData
    } as IntegrationWithCredentials;
}