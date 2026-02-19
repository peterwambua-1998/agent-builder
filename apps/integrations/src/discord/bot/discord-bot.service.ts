// Import required modules
import { Inject, Injectable } from '@nestjs/common';
import { Client, GatewayIntentBits, Partials, Events, Guild } from 'discord.js';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';
import { DiscordService } from '../discord.service';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class DiscordBotService {
    private client: Client;
    private token: string;

    constructor(
        private readonly discordService: DiscordService,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        private readonly adminCredentialsService: AdminCredentialsService
    ) {}

    async start(): Promise<void> {
        this.client.on(Events.MessageCreate, async (message) => {
            try {
                if (message.author.bot) return;

                console.log(
                    `📨 [${message.author.id}] ${message.author.tag}: ${message.content}`
                );

                if (message.guild) {
                    // Fetch the guild owner
                    const owner = await message.guild.fetchOwner();

                    console.log(
                        `👑 Guild Owner: ${owner.user.tag} (${owner.user.id})`
                    );

                    await message.reply(
                        `Hello ${message.author.username}, you said: "${message.content}"\nThis server is owned by ${owner.user.tag}`
                    );
                } else {
                    // Message is a DM
                    await message.reply(
                        `Hello ${message.author.username}, you said: "${message.content}"`
                    );
                }
            } catch (error) {
                console.error('Message handling error:', error);
            }
        });

        await this.client.login(this.token);
    }

    async sendDirectMessage(toDiscordUserId: string, content: string) {
        const user = await this.client.users.fetch(toDiscordUserId);
        if (user) {
            await user.send(content);
        } else {
            throw new Error('User not found');
        }
    }

    /*
     * List guilds that the bot AND the user both have access to
     */
    async listGuildsofuserwithBotAccess(username: string) {
        if (!this.client) {
            await this.setCredentialFromAdmin();
            await this.start();
        }
        // Get user's guilds from the DB
        console.log('listGuildsofuserwithBotAccess', username);

        const userGuilds =
            await this.discordService.findGuildsByUserName(username);
        console.log('userGuilds', userGuilds);
        const userGuildIds = new Set(userGuilds.map((guild) => guild.guildId));
        console.log('userGuildIds set ...........', userGuildIds);

        // Filter bot's guilds to match userGuildIds
        const accessibleGuilds = this.client.guilds.cache
            .filter((guild) => userGuildIds.has(guild.id))
            .map((guild: Guild) => ({
                id: guild.id,
                name: guild.name,
                memberCount: guild.memberCount
            }));

        return accessibleGuilds;
    }

    async listUserGuilds(username: string) {
        try {
            return await this.discordService.findGuildsByUserName(username);
        } catch (error) {
            throw new Error('error fetching');
        }
    }

    async getGuildsWithBotAccessByUserId(username: string) {
        const discordUser =
            await this.discordService.findUserByUserName(username);
        if (!discordUser) throw new Error('Discord user not found');
        return this.listGuildsofuserwithBotAccess(username);
    }

    async getGuildMembers(guildId: string) {
        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) throw new Error('Guild not found');

        // Fetch all members from the API
        await guild.members.fetch();

        return guild.members.cache.map((member) => ({
            id: member.id,
            username: member.user.username,
            discriminator: member.user.discriminator
        }));
    }

    async listChannelsInGuild(guildId: string) {
        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) throw new Error('Guild not found');

        const fetchedGuild = await guild.fetch(); // Ensure up-to-date data
        const channels = await fetchedGuild.channels.fetch(); // Fetch all channels from API

        if (!channels) {
            return 'No channels found';
        }

        return channels
            .filter(
                (channel): channel is NonNullable<typeof channel> =>
                    channel !== null
            )
            .map((channel) => ({
                id: channel.id,
                name: channel.name,
                type: channel.type
            }));
    }

    async logout(): Promise<void> {
        await this.client.destroy();
        console.log('🛑 Bot logged out and client destroyed');
    }

    async sendMessageToChannel(
        guildId: string,
        channelId: string,
        content: string,
        username: string
    ) {
        try {
            if (!this.client) {
                await this.listGuildsofuserwithBotAccess(username);
            }

            const guild = this.client.guilds.cache.get(guildId);
            if (!guild) throw new Error('Guild not found');

            const channel = guild.channels.cache.get(channelId);
            if (!channel || !channel.isTextBased()) {
                throw new Error(
                    'Channel not found or is not a text-based channel'
                );
            }

            await channel.send(content);

            return {
                message: `Message sent to channel ${channelId} in guild ${guildId}`
            };
        } catch (error) {
            console.log(error);
            throw new Error('Failed to send message to channel');
        }
    }

    async setCredentialFromAdmin() {
        const credentials =
            await this.adminCredentialsService.getDiscordBotCredentialsFromAdmin(
                'discord_bot'
            );
        console.log('credentails', credentials);

        this.token = credentials.token;
        const scope = credentials.scope;
        // Convert string[] scope to GatewayIntentBits values
        const intents = scope.map(
            (intent: string) => (GatewayIntentBits as any)[intent] ?? intent
        );
        console.log('intents', intents);

        this.client = new Client({
            intents,
            partials: [Partials.Channel] // Needed to receive DMs
        });
    }

    private async save2Database(
        UserDiscordId: string,
        username: string,
        discriminator: string
    ) {
        //  const [discordUser, created] = await this.discordUserModel.findOrCreate({
        //    where: { discordId: UserDiscordId },
        //    defaults: {
        //      discordId: UserDiscordId,
        //      username,
        //      discriminator,
        //    },
        //  });

        //  if (!created) {
        //    await discordUser.update({
        //      username,
        //      discriminator,
        //    });
        //  }

        return 'User saved to database successfully'; // Placeholder for actual save logic
    }

    private async getDiscordUserId(discordId: string): Promise<string> {
        // Placeholder for the actual user ID retrieval logic
        // const user = await this.discordUserModel.findOne({
        //   where: { discordId },
        // });
        // if (!user) {
        //   throw new Error('Discord user not found');
        // }
        return 'this is a placeholder for the actual user ID retrieval logic';
    }
}
