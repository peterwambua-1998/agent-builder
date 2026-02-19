import {
    Table,
    Column,
    Model,
    PrimaryKey,
    Default,
    DataType,
    Unique
} from 'sequelize-typescript';

@Table({
    tableName: 'comments',
    timestamps: false // since you have no createdAt/updatedAt
})
export class Comment extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Unique
    @Column(DataType.STRING)
    declare youtubeCommentId: string;

    @Column(DataType.STRING)
    declare videoId: string;

    @Column(DataType.STRING)
    declare userEmail: string;

    @Column(DataType.STRING)
    declare authorDisplayName: string;

    @Column(DataType.TEXT)
    declare text: string;

    @Column(DataType.DATE)
    declare publishedAt: Date;
}
