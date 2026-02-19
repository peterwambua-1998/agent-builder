import {
    DataType,
    Model,
    Column,
    PrimaryKey,
    Default,
    Table,
    ForeignKey
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { SmsProvider } from './sms-provider.entity';

export enum SMSStatus {
    PENDING = 'pending',
    SENT = 'sent',
    FAILED = 'failed',
    DELIVERED = 'delivered'
}

@Table({
    tableName: 'sms_logs',
    timestamps: true,
    underscored: true
})
export class SmsLog extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column({ type: DataType.UUID })
    declare id: string;

    @ForeignKey(() => SmsProvider)
    @Column({ type: DataType.UUID, allowNull: false })
    provider_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    phone_number: string;

    @Column({ type: DataType.TEXT, allowNull: false })
    message: string;

    @Column({
        type: DataType.ENUM(...Object.values(SMSStatus)),
        defaultValue: SMSStatus.PENDING
    })
    status: SMSStatus;

    @Column({ type: DataType.STRING, allowNull: true })
    external_message_id: string; // From provider

    @Column({ type: DataType.TEXT, allowNull: true })
    error_message: string;

    @Column({ type: DataType.JSON, allowNull: true })
    response_data: Record<string, any>;

    @Column({ type: DataType.UUID, allowNull: false })
    created_by: string;

    // ➕ Added fields
    @Column({ type: DataType.UUID, allowNull: true })
    declare userId: string;

    @Column({ type: DataType.UUID, allowNull: true })
    declare projectId: string;
}
