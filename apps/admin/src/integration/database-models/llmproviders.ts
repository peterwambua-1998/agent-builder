import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    HasOne
} from 'sequelize-typescript';
import { LlmOptional } from './llm-optional.model';

@Table({ tableName: 'llm_providers', timestamps: true })
export class LlmProvider extends Model<LlmProvider> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        unique: true
    })
    declare name: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare classRef: string;

    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    declare required: string[];

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare optional: string[];

    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    declare argMap: Record<string, string>;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false
    })
    declare status: boolean;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: true
    })
    declare adminControl: boolean;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare iconUrl: string;

    // One-to-One relationship
    @HasOne(() => LlmOptional, { onDelete: 'CASCADE' })
    declare optionalConfig: LlmOptional;

    @Column({ type: DataType.STRING, allowNull: true })
    declare systemInstruction: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare documentation_url: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare description: string;
}
