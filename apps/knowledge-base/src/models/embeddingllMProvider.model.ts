import {
    Column,
    DataType,
    Model,
    Table,
    HasMany,
    PrimaryKey,
    Default
} from 'sequelize-typescript';
import { EmbeddingLLMmodel } from './embedding.model';

@Table({ tableName: 'embeddingModel_providers', timestamps: true })
export class EmbeddingProvider extends Model {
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
        allowNull: true
    })
     declare apiKey: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare documentation_url: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare description: string;

    // Add this part:
    @HasMany(() => EmbeddingLLMmodel, {
        onDelete: 'CASCADE', // Automatically delete child models
        onUpdate: 'CASCADE'
    })
    declare models: EmbeddingLLMmodel[];

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false
    })
    declare status: boolean;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare iconUrl: string;
}
