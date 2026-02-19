import {
    Column,
    DataType,
    Model,
    PrimaryKey,
    Table,
    Index,
    Default
} from 'sequelize-typescript';

@Table({
    tableName: 'video_comment_states'
})
export class VideoCommentState extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare userId: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare videoId: string;

    @Column({ type: DataType.DATE, allowNull: true })
    declare lastCommentTimestamp: Date;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare lastPollTime: Date;

    @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
    declare commentCount: number;
}
