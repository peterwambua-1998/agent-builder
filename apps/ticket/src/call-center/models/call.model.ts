import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    HasMany
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { Note } from './note.model';

@Table({
    tableName: 'calls',
    timestamps: true,
    indexes: [
        { fields: ['userId', 'projectId'] },
        { fields: ['contactId'] },
        { fields: ['status'] },
        { fields: ['createdAt'] }
    ]
})
export class Call extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.STRING)
    declare id: string;
    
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
        type: DataType.UUID,
        allowNull: true
    })
    declare contactId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.ENUM('inbound', 'outbound'),
        allowNull: false,
        defaultValue: 'inbound'
    })
    declare direction: 'inbound' | 'outbound';

    @Column({
        type: DataType.ENUM(
            'pending',
            'active',
            'completed',
            'failed',
            'missed'
        ),
        allowNull: false,
        defaultValue: 'pending'
    })
    declare status: 'pending' | 'active' | 'completed' | 'failed' | 'missed';

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        defaultValue: 0
    })
    declare duration: number; // in seconds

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
        type: DataType.STRING,
        allowNull: true
    })
    declare recordingFilename: string;

    @Column({
        type: DataType.ENUM('RECORDING', 'STOPPED', 'PAUSED'),
        allowNull: true
    })
    declare recordingStatus: 'RECORDING' | 'STOPPED' | 'PAUSED';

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

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare startedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare endedAt: Date;

    @HasMany(() => Note, {
        foreignKey: 'callId',
        onDelete: 'CASCADE'
    })
    declare callNotes: Note[];
}
