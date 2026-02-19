import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { CallCenterSettingsService } from './callcenter-settings.service';
import { CreateCallCenterSettingDto } from './dto/create-callcenter-setting.dto';
import { UpdateCallCenterSettingDto } from './dto/update-callcenter-setting.dto';
import { ICallCenterSetting } from './models/callcenter-setting.model';

// This is the microservice controller, listening for messages
@Controller()
export class CallCenterSettingsController {
    constructor(
        private readonly callCenterSettingsService: CallCenterSettingsService
    ) {}

    @MessagePattern('callcentersettings.create')
    @UsePipes(new ValidationPipe({ transform: true })) // Apply validation pipe
    async create(
        payload: CreateCallCenterSettingDto & {
            userId: string;
            projectId: string;
        }
    ): Promise<
        | ICallCenterSetting
        | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.callCenterSettingsService.create(dto, userId, projectId);
    }

    @MessagePattern('callcentersettings.update')
    @UsePipes(new ValidationPipe({ transform: true })) // Apply validation pipe
    async update(
        payload: UpdateCallCenterSettingDto & {
            id: number;
            userId: string;
            projectId: string;
        }
    ): Promise<
        | ICallCenterSetting
        | { success: boolean; message: string; error: string }
    > {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { id, userId, projectId, ...dto } = payload;
        try {
            const [numberOfAffectedRows, updatedSettings] =
                await this.callCenterSettingsService.update(
                    id,
                    dto,
                    userId,
                    projectId
                );
            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Settings not found or not updated',
                    error: 'Not Found'
                };
            }
            return updatedSettings[0]; // Return the updated setting
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update settings',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('callcentersettings.get')
    async findOne(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        | ICallCenterSetting
        | null
        | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.callCenterSettingsService.findOne(
            payload.projectId,
            payload.userId
        );
    }
}
