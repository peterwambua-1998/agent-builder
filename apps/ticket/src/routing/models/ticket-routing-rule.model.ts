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

@Table({ tableName: 'ticket_routing_rules', timestamps: true })
export class TicketRoutingRule extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare name: string;

    @Column({ type: DataType.TEXT })
    declare description: string;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    declare priority: number;

    @Column({ type: DataType.JSON })
    declare conditions: {
        category?: string[];
        priority?: string[];
        status?: string[];
        customFields?: Record<string, any>;
    };

    @Column({ type: DataType.JSON })
    routing: {
        type: 'agent' | 'team' | 'round_robin' | 'skill_based';
        agentIds?: string[];
        teamIds?: string[];
        skillTags?: string[];
        fallbackAgentId?: string;
    };

    @Column({ type: DataType.BOOLEAN, defaultValue: false })
    useAI: boolean;

    @Column({ type: DataType.JSON })
    aiConfig: {
        enabled: boolean;
        minConfidence: number;
        categoryThreshold: number;
        useForInitialRoutingOnly: boolean;
    };

    @Column({ type: DataType.BOOLEAN, defaultValue: true })
    isActive: boolean;
}
