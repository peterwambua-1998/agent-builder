import { Controller, BadRequestException, HttpException } from '@nestjs/common';
import {
    TelegramClientService,
    TelegramEventService,
    TelegramMessageService,
    TelegramSessionService
} from './services';
import {
    ReplyDto,
    SendMessageDto,
    GetChatMessagesDto,
    PhoneDto
} from './telegram.dto';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller()
export class TelegramController {
    constructor(
        private readonly telegramService: TelegramClientService,
        private readonly telegramEvent: TelegramEventService,
        private readonly telegramMessage: TelegramMessageService,
        private readonly telegramSession: TelegramSessionService
    ) {}

    @MessagePattern('telegram.startLogin')
    async start(@Payload() data: PhoneDto) {
        try {
            return await this.telegramService.startLogin(data.phone);
        } catch (error) {
            console.error('Start login error:', error);
            throw new HttpException(
                `Failed to start login: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.confirmCode')
    async code(
        @Payload() data: { phone: string; code: string; userId?: string }
    ) {
        try {
            const { phone, code, userId = 'testing' } = data;
            return await this.telegramService.confirmCode(phone, code, userId);
        } catch (error) {
            console.error('Confirm code error:', error);
            throw new HttpException(
                `Failed to confirm code: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.getMessages')
    async messages(@Payload() data: PhoneDto & { userId?: string }) {
        const { phone, userId = 'testing' } = data;
        try {
            return await this.telegramMessage.getRecentMessagesByPhone(
                phone,
                userId
            );
        } catch (error) {
            console.error('Get messages error:', error);
            throw new HttpException(
                `Failed to fetch messages: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.getChats')
    async chats(@Payload() data: PhoneDto & { userId?: string }) {
        const { phone, userId = 'testing' } = data;
        try {
            return await this.telegramMessage.listChats(phone, userId);
        } catch (error) {
            console.error('List chats error:', error);
            throw new HttpException(
                `Failed to list chats: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.getChatsWith')
    async chatsWith(@Payload() data: GetChatMessagesDto & { userId?: string }) {
        const { phone, chatid, accessHash, userId = 'testing' } = data;
        try {
            return await this.telegramMessage.getAllMessages(
                phone,
                userId,
                chatid,
                accessHash
            );
        } catch (error) {
            console.error('Chats with error:', error);
            throw new HttpException(
                `Failed to fetch chat messages: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.checkStatusAllAccount')
    async checkStatus(@Payload() data: { userId: string }) {
        const { userId } = data;

        return await this.telegramSession.checkTheStatusOfAllMyAccounts(userId);
    }

    @MessagePattern('telegram.replyMessage')
    async replyChat(@Payload() body: ReplyDto & { userId?: string }) {
        const {
            phoneNumber,
            chatId,
            messageId,
            text,
            userId = 'testing'
        } = body;

        try {
            const result = await this.telegramMessage.replyToMessage(
                phoneNumber,
                chatId,
                messageId,
                userId,
                text
            );

            return { message: result };
        } catch (error) {
            console.error('Reply message error:', error);
            throw new HttpException(
                `Failed to send reply: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.sendMessage')
    async sendMessage(@Payload() data: SendMessageDto & { userId?: string }) {
        const { phone, message, userId = 'testing', accessHash } = data;

        try {
            await this.telegramMessage.sendMessage(
                phone,
                message,
                userId,
                accessHash
            );
            return { message: 'Message sent successfully' };
        } catch (error) {
            console.error('Send message error:', error);
            throw new HttpException(
                `Failed to send message: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.logout')
    async logoutUser(@Payload() data: PhoneDto & { userId?: string }) {
        const { phone, userId = 'testing' } = data;
        try {
            return await this.telegramSession.logOut(phone, userId);
        } catch (error) {
            console.error('Logout error:', error);
            throw new HttpException(
                `Failed to log out user: ${error.message}`,
                400
            );
        }
    }

    @MessagePattern('telegram.hasCredentials')
    async hasCredentials(@Payload() data: { userId: string }) {
        const { userId } = data;
        try {
            return await this.telegramMessage.hasCredentials(userId);
        } catch (error) {
            console.error('Has credentials error:', error);
            throw new HttpException(
                `Failed to check credentials: ${error.message}`,
                400
            );
        }
    }

    // get session for user
    @MessagePattern('telegram.getSession')
    async getSession(@Payload() data: { phone: string; userId: string }) {
        const { phone, userId } = data;
        try {
            return await this.telegramSession.getSession(phone, userId);
        } catch (error) {
            console.error('Get session error:', error);
            throw new HttpException(
                `Failed to get session: ${error.message}`,
                400
            );
        }
    }

    // get user client
    @MessagePattern('telegram.getClient')
    async getClient(@Payload() data: { phone: string; userId: string }) {
        const { phone, userId } = data;
        try {
            const session = await this.telegramSession.getSession(
                phone,
                userId
            );
            if (!session) throw new BadRequestException('Session not found');
            return await this.telegramService.getClient(session);
        } catch (error) {
            console.error('Get client error:', error);
            throw new HttpException(
                `Failed to get client: ${error.message}`,
                400
            );
        }
    }
}
