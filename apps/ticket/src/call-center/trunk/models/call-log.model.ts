import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { SipTrunk } from './sip-trunk.model';

@Table({
    tableName: 'call_logs-trunk',
    timestamps: true,
    indexes: [
        { fields: ['projectId'] },
        { fields: ['userId', 'projectId'] },
        { fields: ['createdAt'] },
        { fields: ['asteriskCallId'] },
        { fields: ['direction', 'status'] }
    ]
})
export class CallLog extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    declare id: string;

    // The project this call belongs to (just an ID, no model)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    // The user who initiated/received the call (just an ID, no model)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare userId: string | null;

    // Which trunk was used for this call
    @ForeignKey(() => SipTrunk)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare sipTrunkId: string | null;

    // 'inbound' | 'outbound'
    @Column({
        type: DataType.STRING(10),
        allowNull: false
    })
    declare direction: string;

    // e.g. '+19785033847'
    @Column({
        type: DataType.STRING(20),
        allowNull: false
    })
    declare fromNumber: string;

    // e.g. '+254795070535'
    @Column({
        type: DataType.STRING(20),
        allowNull: false
    })
    declare toNumber: string;

    // 'initiated' | 'ringing' | 'answered' | 'ended' | 'failed'
    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'initiated'
    })
    declare status: string;

    // Duration in seconds
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 0
    })
    declare durationSecs: number;

    // e.g. 'NOANSWER', 'CONGESTION', 'FAILED'
    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare hangupCause: string | null;

    // Asterisk's Call-ID header — used to match logs to SIP sessions
    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare asteriskCallId: string | null;

    // When the call ended (null if still active)
    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare endedAt: Date | null;

    // --- Associations ---
    @BelongsTo(() => SipTrunk)
    declare sipTrunk: SipTrunk;
}