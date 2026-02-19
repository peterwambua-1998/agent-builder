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
import { Call } from './call.model';

@Table({
    tableName: 'notes',
    timestamps: true,
    indexes: [
        { fields: ['callId'] },
        { fields: ['userId', 'projectId'] },
        { fields: ['createdAt'] }
    ]
})
export class Note extends Model {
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

    @BelongsTo(() => Call, {
        foreignKey: 'callId',
        onDelete: 'CASCADE'
    })
    declare call: Call;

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
        type: DataType.TEXT,
        allowNull: false
    })
    declare content: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare category: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare isPinned: boolean;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare createdBy: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare updatedBy: string;
}
