// models/ivr-session.model.ts
import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo,
    CreatedAt,
    UpdatedAt,
    Index
} from 'sequelize-typescript';
import { IVRFlow } from './ivr-flow.model';
import { Call } from './call.model';

export enum IVRSessionStatus {
    ACTIVE = 'active',
    COMPLETED = 'completed',
    ABANDONED = 'abandoned',
    ERROR = 'error'
}

@Table({
    tableName: 'ivr_sessions',
    timestamps: true,
    indexes: [
        { fields: ['callId'] },
        { fields: ['flowId'] },
        { fields: ['status'] },
        { fields: ['createdAt'] }
    ]
})
export class IVRSession extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Call)
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    @Index
    declare callId: string;

    @BelongsTo(() => Call)
    declare call: Call;

    @ForeignKey(() => IVRFlow)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    @Index
    declare flowId: string;

    @BelongsTo(() => IVRFlow)
    declare flow: IVRFlow;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        comment: 'Current node ID in the flow'
    })
    declare currentNodeId: string;

    @Column({
        type: DataType.ENUM(...Object.values(IVRSessionStatus)),
        allowNull: false,
        defaultValue: IVRSessionStatus.ACTIVE
    })
    @Index
    declare status: IVRSessionStatus;

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: [],
        comment: 'Path of nodes traversed'
    })
    declare navigationPath: Array<{
        nodeId: string;
        timestamp: Date;
        input?: string;
        duration?: number;
    }>;

    @Column({
        type: DataType.JSONB,
        allowNull: true,
        defaultValue: {},
        comment: 'User inputs collected during session'
    })
    declare collectedInputs: Record<string, string>;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Number of invalid inputs'
    })
    declare invalidInputCount: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Number of timeouts'
    })
    declare timeoutCount: number;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When session was completed'
    })
    declare completedAt: Date;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        comment: 'Total session duration in seconds'
    })
    declare duration: number;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        comment: 'How the session ended'
    })
    declare endReason: string;

    @Column({
        type: DataType.JSONB,
        allowNull: true,
        defaultValue: {}
    })
    declare metadata: Record<string, any>;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}