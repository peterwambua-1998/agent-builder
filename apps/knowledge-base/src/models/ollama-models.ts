import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'ollama_models',
    timestamps: true
})
export class OllamaModel extends Model {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
    })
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
    declare model: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: true,
        comment: 'Size of the model in bytes'
    })
    declare size: number;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        comment: 'purpose embed or not'
    })
    declare modelType: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false
    })
    declare isActive: boolean;
}
