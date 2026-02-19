import {
    Table,
    Model,
    Column,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';

import { DataSourceDocument } from './dataSourceDocument.model';

@Table({ tableName: 'DataSources' })
export class DataSource extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({ type: DataType.UUID })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({ type: DataType.STRING })
    declare title: string;

    @Column({ type: DataType.STRING })
    declare fileId: string;

    @Column({ type: DataType.STRING })
    declare pageToken: string;

    @Column({ type: DataType.STRING })
    declare lastRevisionId: string;

    @Default('pending')
    @Column({
        type: DataType.ENUM('pending', 'processed', 'failed'),
        allowNull: false,
        defaultValue: 'pending'
    })
    declare status: 'pending' | 'processed' | 'failed';

    @Column({ type: DataType.INTEGER, allowNull: true })
    declare jobId: number;

    @HasMany(() => DataSourceDocument, { onDelete: 'CASCADE' })
    declare dataSourceDocuments: DataSourceDocument[];
}
