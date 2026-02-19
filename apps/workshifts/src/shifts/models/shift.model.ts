import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    AllowNull,
    HasMany
} from 'sequelize-typescript';
import { ShiftBreak } from './shift-break.model';

@Table({
    tableName: 'shifts',
    timestamps: true
})
export class Shift extends Model<Shift> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    declare name: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    declare description: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'bg-blue-100'
    })
    declare color: string;

    @AllowNull(false)
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 1
    })
    declare agentCount: number;

    @AllowNull(false)
    @Default(true)
    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true
    })
    declare validateBusinessHours: boolean;

    @AllowNull(false)
    @Default('weekly')
    @Column({
        type: DataType.ENUM('weekly', 'once'),
        allowNull: false,
        defaultValue: 'weekly'
    })
    declare recurrence: 'weekly' | 'once';

    @AllowNull(false)
    @Default(1)
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 1
    })
    declare recurrenceCount: number;

    @AllowNull(true)
    @Column(DataType.DATE)
    declare recurrenceEndDate: Date;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare focusArea: string;

    @AllowNull(false)
    @Column({
        type: DataType.ARRAY(DataType.STRING),
        allowNull: false
    })
    declare days: string[];

    @AllowNull(false)
    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    declare schedule: {
        shiftId: string;
        startTime: string;
        endTime: string;
    };

    @AllowNull(true)
    @Column({
        type: DataType.ARRAY(DataType.STRING),
        allowNull: true
    })
    declare skillIds: string[];

    @AllowNull(true)
    @Column({
        type: DataType.ARRAY(DataType.STRING),
        allowNull: true
    })
    declare agentIds: string[];

    @AllowNull(true)
    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare settings: {
        notifications?: {
            notifyAgentsOnAssignment: boolean;
            sendReminders: boolean;
        };
        coverRequests?: {
            allowCoverRequests: boolean;
            autoApproveCoverRequests: boolean;
        };
        overlapMinutes?: number;
    };

    @CreatedAt
    @Column(DataType.DATE)
    declare createdAt: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updatedAt: Date;

    @HasMany(() => ShiftBreak)
    declare breaks: ShiftBreak[];
}
