import {
    Column,
    DataType,
    HasMany,
    HasOne,
    Model,
    Table
} from 'sequelize-typescript';
import { AgentConfig } from './agent-config.model';
import { Variable } from './variable.model';
import { Flow } from './flow.model';
import { SmsConfig } from './sms-config.model';

@Table({
    tableName: 'agent',
    timestamps: true
})
export class Agent extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID
    })
    declare projectId: string;

    @Column({
        type: DataType.UUID
    })
    declare userId: string;

    @Column({
        type: DataType.STRING
    })
    declare name: string;

    @Column({
        type: DataType.BOOLEAN
    })
    declare live: boolean;

    @HasMany(() => AgentConfig, { onDelete: 'CASCADE' })
    agentConfig: AgentConfig[];

    @HasMany(() => Variable, { onDelete: 'CASCADE' })
    variables: Variable[];

    @HasMany(() => Flow, { onDelete: 'CASCADE' })
    flows: Flow[];

    @HasOne(() => SmsConfig, { onDelete: 'CASCADE' })
    smsConfig: SmsConfig;
}
