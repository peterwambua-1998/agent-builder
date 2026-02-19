import {
    Column,
    DataType,
    Model,
    Table,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Intent } from './intent.model';

@Table({
    tableName: 'phrases',
    timestamps: true
})
export class Phrases extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Intent)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare intentId: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare phrase: string;

    @BelongsTo(() => Intent)
    intent: Intent;
}
