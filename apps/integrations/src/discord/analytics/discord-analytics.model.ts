import { Table, Column, Model, DataType } from 'sequelize-typescript';

interface DiscordAnalytic {
    id?: string;
    guildId: string;
    guildName: string;
    date: string; // YYYY-MM-DD for daily stats
    messageCount: number;
    joinCount: number;
    leaveCount: number;
    userCount?: number;
}

@Table({ tableName: 'discord_analytics', timestamps: true })
export class DiscordAnalyticsModel extends Model<
    DiscordAnalytic,
    Partial<DiscordAnalytic>
> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare guildId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare guildName: string;

    @Column({
        type: DataType.DATEONLY,
        allowNull: false
    })
    declare date: string;

    @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
    declare messageCount: number;

    @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
    declare joinCount: number;

    @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
    declare leaveCount: number;

    @Column({ type: DataType.INTEGER, allowNull: true })
    declare userCount?: number;
}
