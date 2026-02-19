import {
    Table,
    Column,
    Model,
    DataType,
    CreatedAt,
    AllowNull
} from 'sequelize-typescript';

export enum UrgencyLevel {
    LOW = 'Low',
    MEDIUM = 'Medium',
    HIGH = 'High',
    CRITICAL = 'Critical'
}

@Table({
    tableName: 'po_suggestions',
    timestamps: true
})
export class POSuggestion extends Model<POSuggestion> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    product_id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    variant_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    supplier_id: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    suggested_quantity: number;

    @Column({
        type: DataType.ENUM(...Object.values(UrgencyLevel)),
        allowNull: true
    })
    urgency_level?: UrgencyLevel;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    reason?: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    current_stock?: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: true
    })
    avg_daily_sales?: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    days_to_stockout?: number;

    @CreatedAt
    declare created_at: Date;
}
