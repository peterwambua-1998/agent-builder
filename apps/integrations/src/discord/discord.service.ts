import { DiscordUser, DiscordGuild } from './discord.models';
import {
    Injectable,
    Logger,
    InternalServerErrorException,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { DiscordGuildAttributes } from './discord.models';

@Injectable()
export class DiscordService {
    private readonly logger = new Logger(DiscordService.name);

    constructor(
        @InjectModel(DiscordUser) private discordUserModel: typeof DiscordUser,
        @InjectModel(DiscordGuild)
        private discordGuildModel: typeof DiscordGuild
    ) {}

    /**
     * Centralized error handler for logging and throwing.
     */
    private handleError(
        context: string,
        error: any,
        userMessage: string
    ): never {
        this.logger.error(`Error in ${context}: ${error.message}`, error.stack);
        throw new InternalServerErrorException(userMessage);
    }

    /**
     * Finds or creates a Discord user and upserts associated guilds.
     * Adds logging and error handling for robustness.
     */
    async findOrCreateUser(
        discordId: string,
        username: string,
        accessToken: string,
        guilds: DiscordGuildAttributes[],
        userId: string
    ): Promise<DiscordUser> {
        try {
            const [user] = await this.discordUserModel.findOrCreate({
                where: { userId },
                defaults: { discordId, username, accessToken, userId }
            });
            this.logger.log(`User found/created: ${userId}`);

            for (const guild of guilds) {
                await this.discordGuildModel.upsert({
                    guildId: guild.guildId,
                    guildName: guild.guildName,
                    discordUserId: discordId
                });
                this.logger.debug(
                    `Upserted guild ${guild.guildId} for user ${discordId}`
                );
            }
            return user;
        } catch (error) {
            this.handleError(
                'findOrCreateUser',
                error,
                'Failed to find or create user'
            );
        }
    }

    /**
     * Finds all guilds for a Discord user.
     * Adds logging and error handling.
     */
    async findGuildsByUserName(username: string): Promise<DiscordGuild[]> {
        try {
            const user = await this.discordUserModel.findOne({
                where: { username }
            });
            if (!user) {
                this.logger.warn(
                    `User not found for guild listing: ${username}`
                );
                throw new NotFoundException('User not found');
            }
            const discordUserId = user.discordId;
            console.log('discorduser id ', discordUserId);
            const guilds = await this.discordGuildModel.findAll({
                where: { discordUserId }
            });
            this.logger.log(
                `Found ${guilds.length} guilds for user ${discordUserId}`
            );
            return guilds;
        } catch (error) {
            this.handleError(
                'findGuildsByUserId',
                error,
                'Failed to find guilds for user'
            );
        }
    }

    /**
     * Finds a Discord user by userId.
     * Throws NotFoundException if not found.
     */
    async findUserByUserName(username: string): Promise<DiscordUser | null> {
        try {
            this.logger.log(`Finding user by userId: ${username}`);
            const result = await this.discordUserModel.findOne({
                where: { username }
            });
            if (!result) {
                this.logger.warn(`User not found: ${username}`);
                throw new NotFoundException('User not found');
            }
            this.logger.log(`Found user: ${username}`);
            return result;
        } catch (error) {
            this.handleError(
                'findUserByuserName',
                error,
                'Failed to find user'
            );
        }
    }

    /**
     * Destroys a Discord user and all associated guilds.
     * Adds logging and error handling.
     */
    async destroyUserAndGuilds(username: string): Promise<void> {
        try {
            const user = await this.discordUserModel.findOne({
                where: { username }
            });
            if (user) {
                await this.discordGuildModel.destroy({
                    where: { discordUserId: user.discordId }
                });
                await user.destroy();
                this.logger.log(
                    `Destroyed user ${username} and associated guilds.`
                );
            } else {
                this.logger.warn(`User not found for destroy: ${username}`);
            }
        } catch (error) {
            this.handleError(
                'destroyUserAndGuilds',
                error,
                'Failed to destroy user and guilds'
            );
        }
    }

    /**
     * Gets a user's access token by Discord ID.
     * Adds logging and error handling.
     */
    async getUserAccessToken(username: string): Promise<string | null> {
        try {
            const user = await this.discordUserModel.findOne({
                where: { username }
            });
            if (user) {
                this.logger.log(`Access token retrieved for user ${username}`);
                return user.accessToken;
            } else {
                this.logger.warn(
                    `User not found for access token: ${username}`
                );
                return null;
            }
        } catch (error) {
            this.handleError(
                'getUserAccessToken',
                error,
                'Failed to get user access token'
            );
        }
    }

    /**
     * Lists all guilds associated with a given userId.
     * Uses model associations for efficient querying.
     */
    async listUserGuilds(username: string): Promise<DiscordGuild[]> {
        try {
            this.logger.log(`Listing guilds for user ${username}`);
            const user = await this.discordUserModel.findOne({
                where: { username },
                include: [DiscordGuild]
            });
            console.log(user);
            if (!user) {
                this.logger.warn(
                    `User not found for guild listing: ${username}`
                );
                throw new NotFoundException('User not founds');
            }
            this.logger.log(
                `Listing ${user.guilds.length} guilds for user ${username}`
            );
            return user.guilds;
        } catch (error) {
            this.handleError(
                'listUserGuilds',
                error,
                'Failed to list user guilds'
            );
        }
    }

    async getAllMyAccounts(userId: string) {
        const accounts = await this.discordUserModel.findAll({
            where: { userId }
        });

        return accounts;
    }
}
