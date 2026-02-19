import {
    Model,
    Table,
    Column,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt
} from 'sequelize-typescript';

@Table({ tableName: 'sla_alerts', timestamps: true })
export class SLAAlert extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare trackerId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare ticketId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({
        type: DataType.ENUM,
        values: [
            '75_percent',
            '90_percent',
            '100_percent',
            'escalation',
            'breached'
        ],
        allowNull: false
    })
    alertType:
        | '75_percent'
        | '90_percent'
        | '100_percent'
        | 'escalation'
        | 'breached';

    @Column({
        type: DataType.ENUM,
        values: ['first_response', 'resolution'],
        allowNull: false
    })
    slaType: 'first_response' | 'resolution';

    @Column({ type: DataType.TEXT })
    message: string;

    @Column({ type: DataType.JSON })
    notifiedUsers: Array<{
        userId: string;
        notifiedAt: Date;
        channel: 'email' | 'in_app' | 'websocket';
    }>;

    @Column({ type: DataType.BOOLEAN, defaultValue: false })
    acknowledged: boolean;

    @Column({ type: DataType.DATE })
    acknowledgedAt: Date;

    @Column({ type: DataType.STRING })
    acknowledgedBy: string;

    @CreatedAt
    triggeredAt: Date;
}
