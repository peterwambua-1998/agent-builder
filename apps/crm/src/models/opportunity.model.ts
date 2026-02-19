import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Lead } from './lead.model';

@Table({
    tableName: 'opportunities',
    timestamps: true,
    paranoid: false
})
export class Opportunity extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @ForeignKey(() => Lead)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare leadId: string;

    // Status of the opportunity
    @Column({
        type: DataType.ENUM('OPEN', 'WON', 'LOST'),
        allowNull: false,
        defaultValue: 'OPEN'
    })
    declare status: string;

    // Order details from conversion (nullable until converted)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare orderId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare orderNumber: string;

    // Client and Contact IDs (nullable for new clients until conversion)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare clientId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare contactId: string;

    // Snapshot of lead data at conversion
    @Column({
        type: DataType.JSON,
        allowNull: true,
        defaultValue: []
    })
    declare products: any[];

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: true
    })
    declare conversionValue: number;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare conversionDate: Date;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare leadScore: number;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare leadCategory: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare leadSource: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare assignedTo: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare convertedBy: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare notes: string;

    @BelongsTo(() => Lead)
    declare lead: Lead;
}
