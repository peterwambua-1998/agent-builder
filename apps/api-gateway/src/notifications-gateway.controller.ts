import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    Inject,
    UseGuards,
    BadRequestException
} from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsGatewayController {
    private readonly notificationsClient: ClientProxy;

    constructor(@Inject('ADMIN_SERVICE') notificationsClient: ClientProxy) {
        this.notificationsClient = notificationsClient;
    }

    @Post()
    async create(@UserId() userId: string, @Body() createNotificationDto: any) {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }
        return firstValueFrom(
            this.notificationsClient.send('notifications.create', {
                createNotificationDto,
                userId
            })
        );
    }

    @Get()
    async findByUser(
        @UserId() userId: string,
        @Query('projectId') projectId?: string
    ) {
        return firstValueFrom(
            this.notificationsClient.send('notifications.findByUserId', {
                userId,
                projectId
            })
        );
    }

    @Get('unread')
    async findUnread(
        @UserId() userId: string,
        @Query('projectId') projectId?: string
    ) {
        return firstValueFrom(
            this.notificationsClient.send('notifications.findUnread', {
                userId,
                projectId
            })
        );
    }

    @Get('unread/count')
    async getUnreadCount(
        @UserId() userId: string,
        @Query('projectId') projectId?: string
    ) {
        return firstValueFrom(
            this.notificationsClient.send('notifications.getUnreadCount', {
                userId,
                projectId
            })
        );
    }

    @Get(':id')
    async findOne(@Param('id') id: string, @UserId() userId: string) {
        return firstValueFrom(
            this.notificationsClient.send('notifications.findOne', {
                id,
                userId
            })
        );
    }

    @Patch(':id/read')
    async markAsRead(@Param('id') id: string, @UserId() userId: string) {
        return firstValueFrom(
            this.notificationsClient.send('notifications.markAsRead', {
                id,
                userId
            })
        );
    }

    @Patch('read-all')
    async markAllAsRead(
        @UserId() userId: string,
        @Query('projectId') projectId?: string
    ) {
        return firstValueFrom(
            this.notificationsClient.send('notifications.markAllAsRead', {
                userId,
                projectId
            })
        );
    }

    @Delete(':id')
    async delete(@Param('id') id: string, @UserId() userId: string) {
        return firstValueFrom(
            this.notificationsClient.send('notifications.delete', {
                id,
                userId
            })
        );
    }
}
