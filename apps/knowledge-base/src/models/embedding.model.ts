// src/embeddings/embedding.model.ts
import {
    Column,
    DataType,
    Model,
    Table,
    ForeignKey,
    BelongsTo,
    HasMany,
    PrimaryKey,
    Default
} from 'sequelize-typescript';
import { EmbeddingProvider } from './embeddingllMProvider.model';

@Table({ tableName: 'embedding_models' })
export class EmbeddingLLMmodel extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    // Connect to provider
    @ForeignKey(() => EmbeddingProvider)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare providerId: string;

    @BelongsTo(() => EmbeddingProvider, { onDelete: 'CASCADE' })
    declare provider: EmbeddingProvider;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false
    })
    declare isActive: boolean;
}
