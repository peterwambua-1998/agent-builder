import {
    DataType,
    Model,
    Column,
    PrimaryKey,
    Default,
    Table
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';

export enum SMSProviderType {
    TWILIO = 'twilio',
    AFRICAS_TALKING = 'africas_talking', // ✅ Fixed: consistent snake_case
    NEXMO = 'nexmo',
    AWS_SNS = 'aws_sns'
}

@Table({
    tableName: 'sms_providers',
    timestamps: true,
    underscored: true
})
export class SmsProvider extends Model<SmsProvider> {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column({ type: DataType.UUID })
    declare id: string;

    // ❌ name removed

    @Column({
        type: DataType.ENUM(...Object.values(SMSProviderType)),
        allowNull: false
    })
    declare provider_type: SMSProviderType;

    @Column({ type: DataType.TEXT, allowNull: false })
    declare api_key: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare api_secret: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare account_sid: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare auth_token: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare sender_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare username: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare from_number: string;

    @Column({ type: DataType.BOOLEAN, defaultValue: true })
    declare is_active: boolean;

    @Column({ type: DataType.BOOLEAN, defaultValue: false })
    declare is_primary: boolean;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    declare sms_sent_count: number;

    @Column({ type: DataType.JSON, allowNull: true })
    declare additional_config: Record<string, any>;

    @Column({ type: DataType.UUID, allowNull: false })
    declare created_by: string;

    @Column({ type: DataType.UUID, allowNull: true })
    declare updated_by: string;

    @Column({ type: DataType.UUID, allowNull: true })
    declare userId: string;

    @Column({ type: DataType.UUID, allowNull: true })
    declare projectId: string;
}
