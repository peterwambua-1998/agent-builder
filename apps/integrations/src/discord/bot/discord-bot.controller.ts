import { Controller, BadRequestException } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { DiscordBotService } from './discord-bot.service';

@Controller()
export class DiscordBotController {
    constructor(private readonly discordService: DiscordBotService) {}

    /**
     * Starts the bot
     */
    @MessagePattern('discord.start')
    async startBot() {
        await this.discordService.start();
        return { message: 'Discord bot started' };
    }

    /**
     * Sends a DM to a specific user by ID
     * @param userId Discord user ID of the recieever
     * @param content Message content
     */
    @MessagePattern('discord.sendDm')
    async sendDm(@Payload() data: { userId: string; content: string }) {
        const { userId, content } = data;
        console.log('Sending DM to user:', userId, 'with content:', content);

        if (!content || !content.trim()) {
            throw new BadRequestException('Content cannot be empty');
        }

        await this.discordService.sendDirectMessage(userId, content);
        return { message: `Message sent to user ${userId}` };
    }

    /**
   * Lists all servers the bot is a member of for the user
   * @param data Discord user ID
   * @returns List of servers

   */
    @MessagePattern('discord.servers.withBotAccess')
    async getServers(@Payload() data: { username: string }) {
        console.log('Fetching servers for user:', data.username, data);
        return await this.discordService.getGuildsWithBotAccessByUserId(
            data.username
        );
    }

    /**
     *
     */
    @MessagePattern('discord.servers.user')
    async getGuilds(@Payload() data: { username: string }) {
        console.log('data', data);

        return await this.discordService.getGuildsWithBotAccessByUserId(
            data.username
        );
    }

    /**
     * Lists all users in a specific server
     * @param serverId ID of the Discord server
     */
    @MessagePattern('discord.serverUsers')
    async getUsers(@Payload() data: { serverId: string }) {
        return this.discordService.getGuildMembers(data.serverId);
    }

    /**
     * list guild channels
     */
    @MessagePattern('discord.guild.channels')
    async listChannelsInGuild(@Payload() data: { guildId: string }) {
        return this.discordService.listChannelsInGuild(data.guildId);
    }

    /***
     * send message to channel
     *
     */
    @MessagePattern('discord.channel.sendMessage')
    async sendMessageToChannel(
        @Payload()
        data: {
            guildId: string;
            channelId: string;
            content: string;
            username: string;
        }
    ) {
        return this.discordService.sendMessageToChannel(
            data.guildId,
            data.channelId,
            data.content,
            data.username
        );
    }
}
