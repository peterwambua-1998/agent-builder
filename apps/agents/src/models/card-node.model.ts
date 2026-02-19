import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { Agent } from './agent.model';
import { ChildNode } from './child-node.model';

@Table({
    tableName: 'CardNode',
    timestamps: true // Assuming you don't want timestamps based on the original model
})
export class CardNode extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Agent)
    @Column({
        type: DataType.UUID
    })
    declare agentId: string;

    @BelongsTo(() => Agent)
    declare agent: Agent;

    @Column({
        type: DataType.TEXT
    })
    declare nodeId: string;

    @Column({
        type: DataType.STRING
    })
    declare title: string;

    @Column({
        type: DataType.STRING
    })
    declare type: string;

    @Column({
        type: DataType.DECIMAL(50, 40)
    })
    declare xPosition: number;

    @Column({
        type: DataType.DECIMAL(50, 40)
    })
    declare yPosition: number;

    @HasMany(() => ChildNode, {
        foreignKey: 'cardNodeId',
        onDelete: 'CASCADE'
    })
    declare childNodes: ChildNode[];
}
