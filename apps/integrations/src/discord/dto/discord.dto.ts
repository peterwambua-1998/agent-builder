import { Optional } from 'sequelize';

// google-user.model.ts
export interface DiscordUser {
    id?: string;
    discordId: string;
    username?: string;
    discriminator?: string;
}

export interface DiscordUserCreationAttributes extends Optional<
    DiscordUser,
    'id'
> {}
