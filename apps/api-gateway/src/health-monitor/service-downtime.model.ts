import { Op } from 'sequelize';
import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    CreatedAt,
    UpdatedAt,
    Index,
    Default
} from 'sequelize-typescript';

export enum ServiceStatus {
    UP = 'up',
    DOWN = 'down',
    DEGRADED = 'degraded'
}

export enum IncidentSeverity {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
    CRITICAL = 'critical'
}

// Enhanced metadata interface with all possible fields
export interface ServiceDowntimeMetadata {
    responseTime?: number;
    previousStatus?: ServiceStatus;
    recoveryTime?: number;
    attempts?: number;
    systemLoadAtRecovery?: any;
    lastAttempt?: any;
    latestResponseTime?: any;
    currentDowntimeDuration?: any;
    lastSuccessfulCheck?: string;
    totalDowntimeDuration?: number;
    recoveryTimestamp?: string;
    autoResolved?: boolean;
    // Enhanced fields for better tracking
    consecutiveFailures?: number;
    consecutiveSuccessesAtRecovery?: number;
    monitoringEndedAt?: string;
    systemLoad?: {
        memory?: { used: number; total: number; percentage: number };
        cpu?: { usage: number };
    };
}

// Define the interface for the model attributes
export interface ServiceDowntimeAttributes {
    id: string;
    serviceName: string;
    status: ServiceStatus;
    severity: IncidentSeverity;
    startTime: Date;
    endTime: Date | null;
    durationMs?: number;
    errorMessage?: string;
    metadata?: ServiceDowntimeMetadata;
    acknowledged: boolean;
    resolved: boolean;
    resolutionNotes?: string;
    createdAt: Date;
    updatedAt: Date;
}

// Define creation attributes (optional fields during creation)
export interface ServiceDowntimeCreationAttributes extends Partial<ServiceDowntimeAttributes> {
    serviceName: string;
    status: ServiceStatus;
    startTime: Date;
}

@Table({
    tableName: 'service_downtimes',
    timestamps: true,
    indexes: [
        {
            fields: ['serviceName', 'status']
        },
        {
            fields: ['startTime']
        },
        {
            fields: ['endTime']
        }
    ]
})
export class ServiceDowntime extends Model<
    ServiceDowntimeAttributes,
    ServiceDowntimeCreationAttributes
> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare id: string;

    @Index
    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        comment:
            'Name of the service (e.g., ADMIN_SERVICE, SUBSCRIPTION_SERVICE)'
    })
    declare serviceName: string;

    @Index
    @Column({
        type: DataType.ENUM(...Object.values(ServiceStatus)),
        allowNull: false,
        comment: 'Current status of the service'
    })
    declare status: ServiceStatus;

    @Column({
        type: DataType.ENUM(...Object.values(IncidentSeverity)),
        allowNull: false,
        defaultValue: IncidentSeverity.MEDIUM,
        comment: 'Severity level of the incident'
    })
    declare severity: IncidentSeverity;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        comment: 'When the service went down or changed status'
    })
    declare startTime: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When the service recovered (null if still down)'
    })
    declare endTime: Date | null;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        comment: 'Duration of downtime in milliseconds'
    })
    declare durationMs?: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true,
        comment: 'Error message or reason for downtime'
    })
    declare errorMessage?: string;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        comment: 'Additional metadata about the incident'
    })
    declare metadata?: ServiceDowntimeMetadata;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether this incident has been acknowledged by admin'
    })
    declare acknowledged: boolean;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether this incident has been resolved'
    })
    declare resolved: boolean;

    @Column({
        type: DataType.TEXT,
        allowNull: true,
        comment: 'Resolution notes or comments'
    })
    declare resolutionNotes?: string;

    @CreatedAt
    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare createdAt: Date;

    @UpdatedAt
    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare updatedAt: Date;

    // Instance method to calculate duration
    calculateDuration(): number {
        if (this.endTime && this.startTime) {
            return this.endTime.getTime() - this.startTime.getTime();
        }
        return Date.now() - this.startTime.getTime();
    }

    // Instance method to check if incident is ongoing
    isOngoing(): boolean {
        return !this.endTime && this.status !== ServiceStatus.UP;
    }

    // Static method to find ongoing incidents
    static async findOngoingIncidents(serviceName?: string) {
        const whereClause: any = {
            endTime: null,
            status: {
                [Op.ne]: ServiceStatus.UP
            }
        };

        if (serviceName) {
            whereClause.serviceName = serviceName;
        }

        return this.findAll({
            where: whereClause,
            order: [['startTime', 'DESC']]
        });
    }

    // Static method to get downtime statistics
    static async getDowntimeStats(serviceName: string, days: number = 30) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const incidents = await this.findAll({
            where: {
                serviceName,
                startTime: {
                    [Op.gte]: startDate
                }
            },
            order: [['startTime', 'DESC']]
        });

        const totalIncidents = incidents.length;
        const totalDowntime = incidents.reduce((sum, incident) => {
            return sum + incident.calculateDuration();
        }, 0);

        const averageDowntime =
            totalIncidents > 0 ? totalDowntime / totalIncidents : 0;
        const uptimePercentage = Math.max(
            0,
            100 - (totalDowntime / (days * 24 * 60 * 60 * 1000)) * 100
        );

        return {
            totalIncidents,
            totalDowntime,
            averageDowntime,
            uptimePercentage: Math.round(uptimePercentage * 100) / 100,
            period: `${days} days`,
            incidents: incidents.map((incident) => ({
                id: incident.id,
                startTime: incident.startTime,
                endTime: incident.endTime,
                duration: incident.calculateDuration(),
                status: incident.status,
                severity: incident.severity,
                errorMessage: incident.errorMessage,
                resolved: incident.resolved
            }))
        };
    }

    // Static method to create with proper typing
    static async createIncident(
        data: ServiceDowntimeCreationAttributes
    ): Promise<ServiceDowntime> {
        return this.create(data);
    }

    // Static method to update incident with proper typing
    static async updateIncident(
        id: string,
        updates: Partial<ServiceDowntimeAttributes>
    ): Promise<[number]> {
        return this.update(updates, { where: { id } });
    }

    // Static method to find by ID with proper typing
    static async findByIdWithType(id: string): Promise<ServiceDowntime | null> {
        return this.findByPk(id);
    }
}
