import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    Index
} from 'sequelize-typescript';
import { Lead } from './lead.model';

export enum ActivityType {
    EMAIL = 'EMAIL',
    CALL = 'CALL',
    MEETING = 'MEETING',
    NOTE = 'NOTE',
    TASK = 'TASK',
    CHATBOT_INTERACTION = 'CHATBOT_INTERACTION',
    FORM_SUBMISSION = 'FORM_SUBMISSION',
    STATUS_CHANGE = 'STATUS_CHANGE',
    ASSIGNMENT_CHANGE = 'ASSIGNMENT_CHANGE',
    SCORE_CHANGE = 'SCORE_CHANGE',
    ASSIGNMENT = 'ASSIGNMENT',
    FOLLOW_UP = 'FOLLOW_UP',
    SMS = 'SMS',
    WHATSAPP = 'WHATSAPP'
}

@Table({
    tableName: 'lead_activities',
    timestamps: true,
    indexes: [{ fields: ['createdAt'] }]
})
export class LeadActivity extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Lead)
    @Index
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare leadId: string;

    @BelongsTo(() => Lead)
    declare lead: Lead;

    @Column({
        type: DataType.ENUM(...Object.values(ActivityType)),
        allowNull: false
    })
    @Index
    declare type: ActivityType;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare title: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        defaultValue: {}
    })
    declare metadata: {
        duration?: number; // in minutes
        outcome?: string;
        nextAction?: string;
        attachments?: string[];
        chatbotConversationId?: string;
        emailThreadId?: string;
        meetingLink?: string;
        phoneNumber?: string;
        previousValue?: any;
        newValue?: any;
    };

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    @Index
    declare performedBy: string;

    @Column({
        type: DataType.DATE,
        defaultValue: DataType.NOW
    })
    declare activityDate: Date;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare isAutomated: boolean;
}
