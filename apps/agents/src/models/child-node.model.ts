import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { CardNode } from './card-node.model';

@Table({
    tableName: 'ChildNodes',
    timestamps: true // Based on the provided express code
})
export class ChildNode extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => CardNode)
    @Column({
        type: DataType.UUID
    })
    declare cardNodeId: string;

    @BelongsTo(() => CardNode)
    declare cardNode: CardNode;

    @Column({
        type: DataType.STRING
    })
    declare type: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare value: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare label: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare url: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare link: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare variable: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare dataSourceId: any;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare typingInputId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare aiNodeId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare numberInputId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare emailInputId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare phoneInputId: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare formInputs: any;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare title: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare subtitle: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false,
        allowNull: true
    })
    declare enhanceText: boolean;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare buttons: any;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare cards: any;

    @Column({
        type: DataType.ENUM('knowledgeBase', 'aiModel'),
        allowNull: true
    })
    declare responseSource: 'knowledgeBase' | 'aiModel';

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare language: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare model: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare prompt: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare instructions: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true,
        allowNull: true
    })
    declare required: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare configured: boolean;

    @Column({
        type: DataType.DECIMAL(3, 2),
        allowNull: true
    })
    declare temperature: number;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare dates: any;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false,
        allowNull: true
    })
    declare autoplay: boolean;

    // @Column({
    //   type: DataType.TEXT,
    //   allowNull: true
    // })
    // declare intentId: string;

    @Column({
        type: DataType.ENUM('upload', 'link'),
        defaultValue: 'upload'
    })
    declare isUploadOrLink: 'upload' | 'link';
}
