import { Optional } from 'sequelize';
import {
    Table,
    Column,
    Model,
    HasMany,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';

interface DiscordUserAttributes {
    userId: string;
    discordId: string;
    username: string;
    accessToken: string;
    guilds?: string[];
}

interface DiscordUserCreationAttributes extends Optional<
    DiscordUserAttributes,
    'discordId'
> {}

@Table({
    tableName: 'discord_users',
    indexes: [
        {
            unique: true,
            fields: ['userId', 'discordId']
        }
    ]
})
export class DiscordUser extends Model<
    DiscordUserAttributes,
    DiscordUserCreationAttributes
> {
    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        primaryKey: true
    })
    declare discordId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare username: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare accessToken: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;

    @HasMany(() => DiscordGuild, 'discordUserId')
    declare guilds: DiscordGuild[];
}

export interface DiscordGuildAttributes {
    id?: number;
    guildId: string;
    guildName: string;
    discordUserId: string;
    user?: DiscordUser;
}

export interface DiscordGuildCreationAttributes extends Omit<
    DiscordGuildAttributes,
    'id'
> {}

@Table({ tableName: 'discord_guilds', timestamps: true })
export class DiscordGuild extends Model<
    DiscordGuildAttributes,
    DiscordGuildCreationAttributes
> {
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

    @ForeignKey(() => DiscordUser)
    @Column({
        type: DataType.BIGINT,
        allowNull: false
    })
    declare discordUserId: string;

    @BelongsTo(() => DiscordUser)
    declare user: DiscordUser;
}
