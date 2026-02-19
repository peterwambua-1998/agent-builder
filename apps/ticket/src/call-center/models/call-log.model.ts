import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { Call } from './call.model';

@Table({
    tableName: 'call_logs',
    timestamps: true,
    indexes: [
        { fields: ['callId'] },
        { fields: ['userId', 'projectId'] },
        { fields: ['createdAt'] }
    ]
})
export class CallLog extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Call)
    @Column({
         type: DataType.STRING,
        allowNull: false
    })
    declare callId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.ENUM('inbound', 'outbound'),
        allowNull: false
    })
    declare direction: 'inbound' | 'outbound';

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        defaultValue: 0
    })
    declare duration: number;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare agentId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare recordingUrl: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare transcription: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare notes: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare metadata: Record<string, any>;
}
