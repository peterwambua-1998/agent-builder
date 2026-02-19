import {
    Controller,
    HttpException,
    UsePipes,
    ValidationPipe
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TelegramMessageService } from '../services';
import { SendMessageDto } from '../dto/send-message.dto';

@Controller()
export class TelegramMessagesController {
    constructor(
        private readonly telegramMessageService: TelegramMessageService
    ) {}

    @MessagePattern('telegram.getChats')
    async chats(@Payload() data: { phone: string; userId?: string }) {
        return this.telegramMessageService.listChats(
            data.phone,
            data.userId ?? 'testing'
        );
    }

    @MessagePattern('telegram.getChatsWith')
    async chatsWith(
        @Payload()
        data: {
            phone: string;
            chatid: string;
            accessHash: number;
            userId: string;
        }
    ) {
        return this.telegramMessageService.getAllMessages(
            data.phone,
            data.userId,
            data.chatid,
            data.accessHash
        );
    }

    @MessagePattern('telegram.replyMessage')
    async replyChat(
        @Payload()
        data: {
            phoneNumber: string;
            chatId: string;
            messageId: number;
            text: string;
            userId: string;
        }
    ) {
        const result = await this.telegramMessageService.replyToMessage(
            data.phoneNumber,
            data.chatId,
            data.messageId,
            data.userId,
            data.text
        );
        return { message: result };
    }

    @MessagePattern('telegram.sendMessage')
    async sendMessage(@Payload() data: SendMessageDto) {
        await this.telegramMessageService.sendMessage(
            data.phone,
            data.message,
            data.userId,
            data.accessHash
        );
        return { message: 'Message sent successfully' };
    }
}
