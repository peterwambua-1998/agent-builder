import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { LlmProvider } from './llmproviders';

@Table({ tableName: 'llm_models', timestamps: true })
export class LlmModel extends Model<LlmModel> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => LlmProvider)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare providerId: string;

    @BelongsTo(() => LlmProvider, { onDelete: 'CASCADE' })
    declare provider: LlmProvider;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true
    })
    declare status: boolean;
}
