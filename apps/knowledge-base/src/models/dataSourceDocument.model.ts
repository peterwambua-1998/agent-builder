import {
    Table,
    Model,
    Column,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { DataSource } from '../models/dataSource.model';

@Table({ tableName: 'DataSourceDocuments' })
export class DataSourceDocument extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({ type: DataType.UUID })
    declare id: string;

    @ForeignKey(() => DataSource)
    @Column({ type: DataType.UUID })
    declare dataSourceId: string;

    @Column({ type: DataType.STRING })
    declare type: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare textSource: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare documentUrl: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare webUrl: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare videoUrl: string;

    @Column({ type: DataType.TEXT, allowNull: true })
    declare audioUrl: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare imageUrl: string;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        comment: 'BullMQ job id'
    })
    declare jobId: string;


    @BelongsTo(() => DataSource, { onDelete: 'CASCADE' })
    declare dataSource: DataSource;
}
