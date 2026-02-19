import {
    Model,
    Column,
    PrimaryKey,
    Default,
    DataType,
    Table
} from 'sequelize-typescript';

@Table({ tableName: 'scheduled_events' })
export class ScheduledEventModel extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare eventType: string;

    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    declare payload: object;

    @Column({
        type: DataType.BIGINT,
        allowNull: false
    })
    declare scheduledTime: number;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        defaultValue: 'pending'
    })
    declare status: string; // 'pending', 'completed', 'failed';

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare errorInfo: string;
}
