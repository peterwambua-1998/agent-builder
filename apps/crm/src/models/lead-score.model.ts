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
    tableName: 'lead_scores',
    timestamps: true
})
export class LeadScore extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Lead)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare leadId: string;

    @BelongsTo(() => Lead)
    declare lead: Lead;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    declare score: number;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare reason: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare factors: {
        engagement: number;
        demographic: number;
        behavioral: number;
        bant: number;
    };

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare aiInsights: {
        confidence: number;
        recommendations: string[];
        riskFactors: string[];
    };
}
