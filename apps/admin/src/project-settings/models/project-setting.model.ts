import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    AllowNull
} from 'sequelize-typescript';

interface BusinessDayHours {
    start: string;
    end: string;
    enabled: boolean;
}

interface BusinessDaysHours {
    Monday: BusinessDayHours;
    Tuesday: BusinessDayHours;
    Wednesday: BusinessDayHours;
    Thursday: BusinessDayHours;
    Friday: BusinessDayHours;
    Saturday: BusinessDayHours;
    Sunday: BusinessDayHours;
}

@Table({
    tableName: 'project_settings',
    timestamps: true
})
export class ProjectSetting extends Model<ProjectSetting> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    projectId: string;

    @AllowNull(false)
    @Default('My Project')
    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        defaultValue: 'My Project'
    })
    projectName: string;

    @AllowNull(false)
    @Default('English')
    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        defaultValue: 'English'
    })
    defaultLanguage: string;

    @AllowNull(false)
    @Default('KES')
    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        defaultValue: 'KES'
    })
    currency: string;

    @AllowNull(false)
    @Default('(UTC+03:00) Nairobi')
    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        defaultValue: '(UTC+03:00) Nairobi'
    })
    timeZone: string;

    @AllowNull(false)
    @Default('TIC2025-00{id}')
    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        defaultValue: 'TIC2025-00{id}'
    })
    ticketNumberFormat: string;

    @AllowNull(false)
    @Default('EMP-{year}-{id}')
    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        defaultValue: 'EMP-{year}-{id}'
    })
    employeeIdFormat: string;

    @AllowNull(false)
    @Default('Monday')
    @Column({
        type: DataType.ENUM(
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday'
        ),
        allowNull: false,
        defaultValue: 'Monday'
    })
    firstDayOfWeek:
        | 'Monday'
        | 'Tuesday'
        | 'Wednesday'
        | 'Thursday'
        | 'Friday'
        | 'Saturday'
        | 'Sunday';

    @AllowNull(false)
    @Default({
        Monday: { start: '08:00', end: '17:00', enabled: true },
        Tuesday: { start: '08:00', end: '17:00', enabled: true },
        Wednesday: { start: '08:00', end: '17:00', enabled: true },
        Thursday: { start: '08:00', end: '17:00', enabled: true },
        Friday: { start: '08:00', end: '17:00', enabled: true },
        Saturday: { start: '09:00', end: '13:00', enabled: true },
        Sunday: { start: '09:00', end: '17:00', enabled: false }
    })
    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    businessDaysHours: BusinessDaysHours;

    @AllowNull(false)
    @Default(true)
    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true
    })
    isActive: boolean;

    @CreatedAt
    @Column(DataType.DATE)
    declare createdAt: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updatedAt: Date;
}
