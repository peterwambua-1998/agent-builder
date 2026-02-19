// models/ivr-flow.model.ts
import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    Index
} from 'sequelize-typescript';

export enum IVRNodeType {
    MENU = 'menu',
    MESSAGE = 'message',
    QUEUE = 'queue',
    TRANSFER = 'transfer',
    VOICEMAIL = 'voicemail',
    CALLBACK = 'callback',
    HOURS_CHECK = 'hours_check',
    GATHER_INPUT = 'gather_input',
    HANGUP = 'hangup',
    SUB_FLOW = 'sub_flow'
}

export enum IVRActionType {
    GOTO = 'goto',
    TRANSFER = 'transfer',
    QUEUE = 'queue',
    HANGUP = 'hangup',
    VOICEMAIL = 'voicemail',
    CALLBACK = 'callback'
}

export interface IVRNode {
    id: string;
    type: IVRNodeType;
    label: string;
    position: { x: number; y: number };
    config: {
        audioFile?: string;
        textToSpeech?: string;
        voice?: 'male' | 'female' | 'neutral';
        language?: string;
        timeout?: number;
        retries?: number;
        maxDigits?: number;
        finishOnKey?: string;
        queueId?: string;
        transferNumber?: string;
        voicemailBoxId?: string;
        subFlowId?: string;
        businessHours?: {
            monday?: { start: string; end: string; enabled: boolean };
            tuesday?: { start: string; end: string; enabled: boolean };
            wednesday?: { start: string; end: string; enabled: boolean };
            thursday?: { start: string; end: string; enabled: boolean };
            friday?: { start: string; end: string; enabled: boolean };
            saturday?: { start: string; end: string; enabled: boolean };
            sunday?: { start: string; end: string; enabled: boolean };
        };
        holidays?: Array<{ date: string; name: string }>;
    };
    options?: {
        [key: string]: {
            label: string;
            action: IVRActionType;
            target: string;
        };
    };
}

export interface IVRConnection {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string;
    label?: string;
}

@Table({
    tableName: 'ivr_flows',
    timestamps: true,
    indexes: [
        { fields: ['projectId'] },
        { fields: ['isActive'] },
        { fields: ['isDefault'] }
    ]
})
export class IVRFlow extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    @Index
    declare projectId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        comment: 'Starting node ID'
    })
    declare entryPoint: string;

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: []
    })
    declare nodes: IVRNode[];

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: []
    })
    declare connections: IVRConnection[];

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false
    })
    @Index
    declare isActive: boolean;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Default IVR flow for project'
    })
    @Index
    declare isDefault: boolean;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        comment: 'Category/tag for organization'
    })
    declare category: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Number of times this flow has been used'
    })
    declare usageCount: number;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'Last time this flow was used'
    })
    declare lastUsedAt: Date;

    @Column({
        type: DataType.JSONB,
        allowNull: true,
        defaultValue: {},
        comment: 'Additional settings and configuration'
    })
    declare settings: {
        enableRecording?: boolean;
        recordingFormat?: 'mp3' | 'wav';
        maxCallDuration?: number;
        enableAnalytics?: boolean;
        fallbackNumber?: string;
        timeZone?: string;
    };

    @Column({
        type: DataType.JSONB,
        allowNull: true,
        defaultValue: {},
        comment: 'Analytics and statistics'
    })
    declare analytics: {
        totalCalls?: number;
        avgDuration?: number;
        completionRate?: number;
        dropoffPoints?: Record<string, number>;
    };

    @CreatedAt
   declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}