import {
    Model,
    Table,
    Column,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';

@Table({ tableName: 'sla_policies', timestamps: true })
export class SLAPolicy extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({ type: DataType.STRING, allowNull: false })
    name: string;

    @Column({ type: DataType.TEXT })
    description: string;

    @Column({ type: DataType.JSON })
    conditions: {
        category?: string[];
        priority?: string[];
        status?: string[];
    };

    @Column({ type: DataType.INTEGER, allowNull: false })
    firstResponseMinutes: number;

    @Column({ type: DataType.INTEGER, allowNull: false })
    resolutionMinutes: number;

    @Column({ type: DataType.INTEGER })
    escalationThresholdMinutes: number;

    @Column({ type: DataType.JSON })
    businessHours: {
        enabled: boolean;
        startTime: string; // HH:mm format
        endTime: string;
        timezone: string;
    };

    @Column({ type: DataType.BOOLEAN, defaultValue: true })
    excludeWeekends: boolean;

    @Column({ type: DataType.BOOLEAN, defaultValue: true })
    excludeHolidays: boolean;

    @Column({ type: DataType.STRING, defaultValue: 'active' })
    status: string;

    @Column({ type: DataType.BOOLEAN, defaultValue: true })
    isActive: boolean;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    priority: number;
}
