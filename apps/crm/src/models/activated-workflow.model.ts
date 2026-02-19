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

  @Table({ tableName: 'activated_workflows', timestamps: true })
  export class ActivatedWorkflow extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare adminWorkflowId: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare workflowName: string;

    @Column({
        type: DataType.ENUM,
        values: [
            'ticket_routing',
            'sla_management',
            'agent_assist',
            'custom',
            'time_based'
        ],
        defaultValue: 'ticket_routing'
    })
    declare workflowType: string;

    @Column({ type: DataType.JSON, allowNull: true })
    declare configuration: {
        autoFollowUpHours?: number;
        closeStaleAfterDays?: number;
        staleTicketStatusId?: string;
        slaBreachEnabled?: boolean;
        leadFollowUpDelay?: number;
        leadFollowUpChannel?: string;
        leadFollowUpNotes?: string;
        leadFollowUpPriority?: string;
        provider?: string;
        chatModel?: string;
        embeddingModel?: string;
        temperature?: number;
        instructions?: string;
        [key: string]: any;
    };

    @Column({ type: DataType.JSON, allowNull: false })
    declare workflowDefinition: {
        nodes: any[];
        edges: any[];
        variables: any[];
        configuration: any;
    };

    @Column({ type: DataType.JSON, allowNull: false })
    declare knowledgebases: Array<{
        adminKnowledgebaseId: string;
        name: string;
    }>;

    @Column({ type: DataType.BOOLEAN, defaultValue: true })
    declare isActive: boolean;

    @Column({ type: DataType.STRING, defaultValue: '1.0.0' })
    declare version: string;

    @Column({ type: DataType.DATE })
    declare activatedAt: Date;

    @Column({ type: DataType.DATE })
    lastSyncedAt: Date;

    @Column({ type: DataType.DATE })
    lastExecutedAt: Date;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    totalExecutions: number;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    successfulExecutions: number;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    failedExecutions: number;
  }
