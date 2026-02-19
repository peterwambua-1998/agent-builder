import {
    Model,
    Table,
    Column,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt
} from 'sequelize-typescript';

@Table({ tableName: 'ticket_routing_logs', timestamps: true })
export class TicketRoutingLog extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare ticketId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({
        type: DataType.ENUM,
        values: ['manual', 'rule-based', 'ai-powered'],
        defaultValue: 'manual'
    })
    routingMethod: 'manual' | 'rule-based' | 'ai-powered';

    @Column({ type: DataType.UUID })
    ruleId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    assignedTo: string;

    @Column({ type: DataType.FLOAT })
    confidenceScore: number;

    @Column({ type: DataType.JSON })
    aiAnalysis: {
        category?: string;
        sentiment?: string;
        priority?: string;
        keywords?: string[];
        confidenceBreakdown?: Record<string, number>;
    };

    @Column({ type: DataType.JSON })
    routingDetails: {
        criteria?: string[];
        scoringFactors?: Record<string, number>;
        alternativeAssignees?: Array<{ agentId: string; score: number }>;
    };

    @CreatedAt
    routedAt: Date;
}
