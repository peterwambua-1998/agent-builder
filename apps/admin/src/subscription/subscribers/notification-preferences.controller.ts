import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { NotificationPreferencesService } from './notification-preferences.service';
import type { CreateNotificationPreferenceDto } from './dto/create-notification-preference.dto';
import type { UpdateNotificationPreferenceDto } from './dto/update-notification-preference.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class NotificationPreferencesController {
    constructor(
        private readonly notificationPreferencesService: NotificationPreferencesService
    ) {}

    @MessagePattern('subscription.notification-preferences.create')
    async create(data: {
        createPreferencesDto: CreateNotificationPreferenceDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.notificationPreferencesService.create(
                data.createPreferencesDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Notification preferences created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create notification preferences',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.notification-preferences.findBySubscriber')
    async findBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.notificationPreferencesService.findBySubscriber(
                    data.subscriberId,
                    data.userId
                );
            if (!result) {
                return ResponseUtil.error(
                    'Notification preferences not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Notification preferences retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve notification preferences',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.notification-preferences.update')
    async update(data: {
        subscriberId: number;
        updatePreferencesDto: UpdateNotificationPreferenceDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.notificationPreferencesService.update(
                data.subscriberId,
                data.updatePreferencesDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Notification preferences not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Notification preferences updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update notification preferences',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.notification-preferences.upsert')
    async upsert(data: {
        subscriberId: number;
        preferenceData: Partial<CreateNotificationPreferenceDto>;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.notificationPreferencesService.upsert(
                data.subscriberId,
                data.preferenceData,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Notification preferences saved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to save notification preferences',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.notification-preferences.remove')
    async remove(data: {
        subscriberId: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.notificationPreferencesService.remove(
                data.subscriberId,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Notification preferences not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                null,
                'Notification preferences deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete notification preferences',
                error.message,
                500
            );
        }
    }
}
