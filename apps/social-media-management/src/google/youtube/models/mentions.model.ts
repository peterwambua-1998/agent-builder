import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo,
    CreatedAt,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'mentions',
    timestamps: true
})
export class Mention extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare videoId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare userEmail: string;

    @AllowNull(false)
    @Column(DataType.TEXT)
    text: string;

    @AllowNull(true)
    @Column(DataType.JSONB)
    metadata: any;

    @AllowNull(true)
    @Column(DataType.STRING)
    sentiment?: string;
}
