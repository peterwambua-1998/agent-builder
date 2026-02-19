import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PreferencesService } from './preferences.service';
import type { CreatePreferenceDto } from './dto/create-preference.dto';
import type { UpdatePreferenceDto } from './dto/update-preference.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class PreferencesController {
    constructor(private readonly preferencesService: PreferencesService) {}

    @MessagePattern('subscription.preferences.create')
    async create(data: {
        createPreferenceDto: CreatePreferenceDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.preferencesService.create(
                data.createPreferenceDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Preference created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create preference',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.preferences.findBySubscriber')
    async findBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.preferencesService.findBySubscriber(
                data.subscriberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Preferences retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve preferences',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.preferences.findByKey')
    async findByKey(data: {
        subscriberId: number;
        preferenceKey: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.preferencesService.findByKey(
                data.subscriberId,
                data.preferenceKey,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Preference not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Preference retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve preference',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.preferences.update')
    async update(data: {
        subscriberId: number;
        preferenceKey: string;
        updatePreferenceDto: UpdatePreferenceDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.preferencesService.update(
                data.subscriberId,
                data.preferenceKey,
                data.updatePreferenceDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Preference not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Preference updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update preference',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.preferences.upsert')
    async upsert(data: {
        subscriberId: number;
        preferenceKey: string;
        preferenceValue: string;
        source?: string;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.preferencesService.upsert(
                data.subscriberId,
                data.preferenceKey,
                data.preferenceValue,
                data.source,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Preference saved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to save preference',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.preferences.remove')
    async remove(data: {
        subscriberId: number;
        preferenceKey: string;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.preferencesService.remove(
                data.subscriberId,
                data.preferenceKey,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Preference not found', null, 404);
            }
            return ResponseUtil.success(
                null,
                'Preference deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete preference',
                error.message,
                500
            );
        }
    }
}
