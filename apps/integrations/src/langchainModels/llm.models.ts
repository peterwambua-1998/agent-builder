import {
    Model,
    Column,
    PrimaryKey,
    Default,
    DataType,
    Table
} from 'sequelize-typescript';

@Table({
    tableName: 'llm_models_data',
})
export class LLMModelData extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare providerId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare provider: string;

    //model name
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare model: string;

    //model type (e.g., chatting, embedding)
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare modelType: string;

    // temperature
    @Column({
        type: DataType.FLOAT,
        allowNull: true
    })
    declare temperature: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare apiKey: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare instanceName: string;

    //deploymentName
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare deploymentName: string;

    //version
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare version: string;

    //accesskey
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare accessKey: string;

    //secretKey
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare secretKey: string;

    //region
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare region: string;

    //account id
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare accountId: string;

    // team
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare team: string;

    //serviceurl
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare serviceUrl: string;

    //groupId
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare groupId: string;

    // folderID
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare folderID: string;

    //projectId
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare projectId: string;

    //maxTokens
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare maxTokens: string;

    //maxRetries
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare maxRetries: string;
}
