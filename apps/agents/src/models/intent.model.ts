import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { Phrases } from './phrases.model';

@Table({
    tableName: 'intent',
    timestamps: true
})
export class Intent extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.FLOAT,
        allowNull: false
    })
    declare score: number;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare agentId: string;

    @HasMany(() => Phrases, { onDelete: 'CASCADE' })
    phrases: Phrases[];
}
