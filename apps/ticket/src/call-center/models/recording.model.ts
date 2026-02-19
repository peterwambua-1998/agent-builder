import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { Call } from './call.model';

@Table({
    tableName: 'recordings',
    timestamps: true
})
export class Recording extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Call)
    @Column({
    type: DataType.STRING, 
    allowNull: false,
    })
    declare callId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare startedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare endedAt: Date;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        comment: 'Duration in seconds'
    })
    declare duration: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
   declare  fileUrl: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: true,
        comment: 'File size in bytes'
    })
    declare fileSize: number;

    @Column({
        type: DataType.STRING(10),
        allowNull: false,
        defaultValue: 'mp3'
    })
    declare format: string;

    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'recording',
        comment: 'Status: recording, completed, failed'
    })
    declare status: string;

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare metadata: any;

    @CreatedAt
    @Column({
        type: DataType.DATE
    })
    declare createdAt: Date;

    @UpdatedAt
    @Column({
        type: DataType.DATE
    })
    declare updatedAt: Date;

    @BelongsTo(() => Call)
    declare call: Call;
}