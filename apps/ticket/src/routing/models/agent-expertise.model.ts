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

@Table({ tableName: 'agent_expertise', timestamps: true })
export class AgentExpertise extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare agentId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({ type: DataType.JSON })
    declare expertiseTags: string[];

    @Column({ type: DataType.JSON })
    declare categoryExpertise: {
        [category: string]: number; // Score 0-100
    };

    @Column({ type: DataType.INTEGER, defaultValue: 10 })
    declare maxTicketsPerDay: number;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    declare currentTicketCount: number;

    @Column({
        type: DataType.ENUM,
        values: ['available', 'busy', 'offline'],
        defaultValue: 'available'
    })
    declare status: 'available' | 'busy' | 'offline';

    @Column({ type: DataType.FLOAT, defaultValue: 5.0 })
    declare performanceScore: number; // 0-10 scale

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    declare resolvedTicketsCount: number;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    declare averageResolutionTimeHours: number;

    @Column({ type: DataType.FLOAT, defaultValue: 0 })
    declare customerSatisfactionScore: number;
}
