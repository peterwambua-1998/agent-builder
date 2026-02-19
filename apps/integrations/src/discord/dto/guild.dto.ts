import { Optional } from 'sequelize';

// Define DiscordUserAttributes interface
export interface DiscordUserAttributes {
    id: number;
    guildId: string;
    guildName: string;
    discordUserId: string;
}

export interface DiscordUserCreationAttributes extends Optional<
    DiscordUserAttributes,
    'id'
> {}
