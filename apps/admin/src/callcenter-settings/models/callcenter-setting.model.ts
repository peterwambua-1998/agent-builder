import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    AllowNull,
    Default
} from 'sequelize-typescript';

// Define BusinessHour and CallCenterStats interfaces directly here for the model's types
interface BusinessHour {
    dayOfWeek: string;
    isOpen: boolean;
    startTime: string | null;
    endTime: string | null;
    partialClosure: boolean;
    closureStart: string | null;
    closureEnd: string | null;
}

interface CallCenterStats {
    active_agents: number;
    total_agents: number;
    current_queue: number;
    avg_wait_time: number;
    avg_handling_time: number;
}

// Define ICallCenterSetting interface directly here, as it's the model's specific shape
export interface ICallCenterSetting {
    id?: number;
    projectId: string;
    userId: string;
    maxWaitTime: number;
    use24HourFormat: boolean;
    welcomeMessage: string;
    outOfOfficeMessage: string;
    notOpenYetMessage: string;
    businessHours: BusinessHour[]; // Use the locally defined BusinessHour type
    stats: CallCenterStats; // Use the locally defined CallCenterStats type
    createdAt?: Date;
    updatedAt?: Date;
}

@Table({
    tableName: 'callcenter_settings',
    timestamps: true
})
export class CallCenterSetting
    extends Model<ICallCenterSetting>
    implements ICallCenterSetting
{
    @PrimaryKey
    @AutoIncrement
    @Column(DataType.INTEGER)
    declare id: number;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare projectId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
   declare userId: string;

    @AllowNull(false)
    @Column(DataType.INTEGER)
    declare maxWaitTime: number;

@AllowNull(true)
@Default(true)
@Column({
  type: DataType.BOOLEAN,
  field: 'use24hourformat', 
})
declare use24HourFormat: boolean;

    @AllowNull(false)
    @Column(DataType.TEXT)
    declare welcomeMessage: string;

    @AllowNull(false)
    @Column(DataType.TEXT)
    declare outOfOfficeMessage: string;

    @AllowNull(false)
    @Column(DataType.TEXT)
    declare notOpenYetMessage: string;

    @AllowNull(false)
    @Column(DataType.JSON)
    declare businessHours: BusinessHour[];

    @AllowNull(false)
    @Column(DataType.JSON)
    declare stats: CallCenterStats;
}