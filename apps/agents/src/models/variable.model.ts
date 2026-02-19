import {
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    Model,
    Table
} from 'sequelize-typescript';
import { Agent } from './agent.model';
import sequelize from 'sequelize';

@Table({
    tableName: 'variables',
    timestamps: true
})
export class Variable extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Agent)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare agentId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
        // defaultValue: sequelize.literal('gen_random_uuid()'),
    })
    declare adminVariableId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare type: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description?: string;

    @Column(DataType.STRING)
    declare database: string;

    @Column(DataType.STRING)
    declare table: string;

    @Column(DataType.STRING)
    declare column: string;

    // Relationships
    @BelongsTo(() => Agent, { onDelete: 'CASCADE' })
    agent: Agent;
}
