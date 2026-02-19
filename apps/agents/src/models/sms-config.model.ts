import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Agent } from './agent.model';

@Table({
    tableName: 'sms_config',
    timestamps: true
})
export class SmsConfig extends Model {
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
    declare userId: string;

    @ForeignKey(() => Agent)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        unique: true
    })
    declare agentId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare apiKey: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare username: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string; // The number to listen to

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare shortCode: string; // Optional shortcode

    @BelongsTo(() => Agent)
    agent: Agent;
}
