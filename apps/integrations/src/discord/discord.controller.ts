import { Controller, BadRequestException } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { DiscordService } from './discord.service';

/**
 * DiscordController
 *
 * Handles incoming messages related to Discord operations from other microservices.
 * Each method is triggered when a message with a specific pattern (key) is received.
 */
@Controller()
export class DiscordController {
    constructor(private readonly discordService: DiscordService) {}

    /**
     * List all guilds (servers) that a given user is a member of.
     *
     * Triggered by a message with the pattern: "discord.user.guilds"
     * Payload must include a valid `UserId` string.
     *
     * @param data - Payload object containing the UserId
     * @returns Promise with an array of guild objects the user belongs to
     * @throws BadRequestException if payload is missing or invalid
     */
    @MessagePattern('discord.user.allguilds')
    async listAllUserGuilds(@Payload() data: { username: string }) {
        // Validate payload before proceeding
        console.log('Received payload for listAllUserGuilds:', data);
        const { username } = data;
        if (!data.username) {
            throw new BadRequestException(
                'Invalid payload: " username" is required and must be a non-empty string'
            );
        }
        const result = this.discordService.listUserGuilds(username);
        return result;
    }
}
