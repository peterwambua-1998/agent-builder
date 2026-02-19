import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { LlmProvider } from './llmproviders';

@Table({ tableName: 'llm_optional', timestamps: true })
export class LlmOptional extends Model<LlmOptional> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => LlmProvider)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        unique: true
    })
    declare providerId: string;

    @BelongsTo(() => LlmProvider, { onDelete: 'CASCADE' })
    declare provider: LlmProvider;

    @Column({ type: DataType.STRING, allowNull: true })
    declare temperature: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare maxTokens: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare maxRetries: string;
}
