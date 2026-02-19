import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default
} from 'sequelize-typescript';

export enum ServiceStatus {
    UP = 'UP',
    DOWN = 'DOWN'
}

@Table({
    tableName: 'health_checks',
    timestamps: true
})
export class HealthCheck extends Model<HealthCheck> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    serviceName: string;

    @Column({
        type: DataType.ENUM(...Object.values(ServiceStatus)),
        allowNull: false
    })
    status: ServiceStatus;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    timestamp: Date;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        comment: 'Downtime duration in milliseconds'
    })
    downtimeDuration: number;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    downSince: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    upSince: Date;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    errorMessage: string;
}
