import { Injectable } from '@nestjs/common';
import { GeneralSetting } from './models/general-setting.model';
import type { CreateGeneralSettingDto } from './dto/create-general-setting.dto';
import type { UpdateGeneralSettingDto } from './dto/update-general-setting.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class GeneralSettingsService {
    constructor(
        @InjectModel(GeneralSetting)
        private readonly generalSettingModel: typeof GeneralSetting
    ) {}

    async create(
        createGeneralSettingDto: CreateGeneralSettingDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: GeneralSetting;
        error?: string;
    }> {
        try {
            // Check if active settings already exist for this user
            const existingSettings = await this.generalSettingModel.findOne({
                where: { userId, isActive: true }
            });

            if (existingSettings) {
                return {
                    success: false,
                    message: 'Settings creation failed',
                    error: 'Active general settings already exist for this user. Please update existing settings or deactivate them first.'
                };
            }

            const settings = await this.generalSettingModel.create({
                userId,
                systemName: createGeneralSettingDto.systemName || 'eGov',
                systemVersion: createGeneralSettingDto.systemVersion || '1.0.0',
                defaultLanguage:
                    createGeneralSettingDto.defaultLanguage || 'English',
                timeZone:
                    createGeneralSettingDto.timeZone || '(UTC+03:00) Nairobi',
                ticketNumberFormat:
                    createGeneralSettingDto.ticketNumberFormat ||
                    'TIC2025-00{id}',
                employeeIdFormat:
                    createGeneralSettingDto.employeeIdFormat ||
                    'EMP-{year}-{id}',
                firstDayOfWeek:
                    createGeneralSettingDto.firstDayOfWeek || 'Monday',
                businessDaysHours:
                    createGeneralSettingDto.businessDaysHours || {
                        Monday: { start: '08:00', end: '17:00', enabled: true },
                        Tuesday: {
                            start: '08:00',
                            end: '17:00',
                            enabled: true
                        },
                        Wednesday: {
                            start: '08:00',
                            end: '17:00',
                            enabled: true
                        },
                        Thursday: {
                            start: '08:00',
                            end: '17:00',
                            enabled: true
                        },
                        Friday: { start: '08:00', end: '17:00', enabled: true },
                        Saturday: {
                            start: '09:00',
                            end: '13:00',
                            enabled: true
                        },
                        Sunday: { start: '09:00', end: '17:00', enabled: false }
                    },
                isActive: createGeneralSettingDto.isActive ?? true
            } as any);

            return {
                success: true,
                message: 'General settings created successfully',
                data: settings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Settings creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: GeneralSetting[];
        error?: string;
    }> {
        try {
            const settings = await this.generalSettingModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'General settings retrieved successfully',
                data: settings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve general settings',
                error: error.message
            };
        }
    }

    async findActive(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            const settings = await this.generalSettingModel.findOne({
                where: { userId, isActive: true }
            });

            if (!settings) {
                // Return default settings if none exist
                const defaultSettings = {
                    systemName: 'eGov',
                    systemVersion: '1.0.0',
                    defaultLanguage: 'English',
                    timeZone: '(UTC+03:00) Nairobi',
                    ticketNumberFormat: 'TIC2025-00{id}',
                    employeeIdFormat: 'EMP-{year}-{id}',
                    firstDayOfWeek: 'Monday',
                    businessDaysHours: {
                        Monday: { start: '08:00', end: '17:00', enabled: true },
                        Tuesday: {
                            start: '08:00',
                            end: '17:00',
                            enabled: true
                        },
                        Wednesday: {
                            start: '08:00',
                            end: '17:00',
                            enabled: true
                        },
                        Thursday: {
                            start: '08:00',
                            end: '17:00',
                            enabled: true
                        },
                        Friday: { start: '08:00', end: '17:00', enabled: true },
                        Saturday: {
                            start: '09:00',
                            end: '13:00',
                            enabled: true
                        },
                        Sunday: { start: '09:00', end: '17:00', enabled: false }
                    }
                };

                return {
                    success: true,
                    message: 'Default general settings retrieved',
                    data: defaultSettings
                };
            }

            // Format response to match expected structure
            const formattedSettings = {
                systemName: settings.systemName,
                systemVersion: settings.systemVersion,
                defaultLanguage: settings.defaultLanguage,
                timeZone: settings.timeZone,
                ticketNumberFormat: settings.ticketNumberFormat,
                employeeIdFormat: settings.employeeIdFormat,
                firstDayOfWeek: settings.firstDayOfWeek,
                businessDaysHours: settings.businessDaysHours
            };

            return {
                success: true,
                message: 'Active general settings retrieved successfully',
                data: formattedSettings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve active general settings',
                error: error.message
            };
        }
    }

    async findOne(
        id: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: GeneralSetting;
        error?: string;
    }> {
        try {
            const settings = await this.generalSettingModel.findOne({
                where: { id, userId }
            });

            if (!settings) {
                return {
                    success: false,
                    message: 'General settings not found',
                    error: `General settings with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'General settings retrieved successfully',
                data: settings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve general settings',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateGeneralSettingDto: UpdateGeneralSettingDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: GeneralSetting;
        error?: string;
    }> {
        try {
            const settingsResult = await this.findOne(id, userId);
            if (!settingsResult.success) {
                return settingsResult;
            }

            const settings = settingsResult.data!;
            await settings.update(updateGeneralSettingDto);

            return {
                success: true,
                message: 'General settings updated successfully',
                data: settings
            };
        } catch (error) {
            return {
                success: false,
                message: 'General settings update failed',
                error: error.message
            };
        }
    }

    async updateActive(
        updateGeneralSettingDto: UpdateGeneralSettingDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            let settings = await this.generalSettingModel.findOne({
                where: { userId, isActive: true }
            });

            if (!settings) {
                // Create new settings if none exist
                const createResult = await this.create(
                    updateGeneralSettingDto,
                    userId
                );
                if (!createResult.success) {
                    return createResult;
                }
                settings = createResult.data!;
            } else {
                // Update existing settings
                await settings.update(updateGeneralSettingDto);
            }

            // Format response to match expected structure
            const formattedSettings = {
                systemName: settings.systemName,
                systemVersion: settings.systemVersion,
                defaultLanguage: settings.defaultLanguage,
                timeZone: settings.timeZone,
                ticketNumberFormat: settings.ticketNumberFormat,
                employeeIdFormat: settings.employeeIdFormat,
                firstDayOfWeek: settings.firstDayOfWeek,
                businessDaysHours: settings.businessDaysHours
            };

            return {
                success: true,
                message: 'Active general settings updated successfully',
                data: formattedSettings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Active general settings update failed',
                error: error.message
            };
        }
    }

    async remove(
        id: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        error?: string;
    }> {
        try {
            const settingsResult = await this.findOne(id, userId);
            if (!settingsResult.success) {
                return {
                    success: false,
                    message: 'General settings deletion failed',
                    error: settingsResult.error
                };
            }

            await settingsResult.data!.destroy();

            return {
                success: true,
                message: 'General settings deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'General settings deletion failed',
                error: error.message
            };
        }
    }

    async getBusinessHours(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            const activeSettings = await this.findActive(userId);
            if (!activeSettings.success) {
                return activeSettings;
            }

            return {
                success: true,
                message: 'Business hours retrieved successfully',
                data: activeSettings.data.businessDaysHours
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve business hours',
                error: error.message
            };
        }
    }

    async updateBusinessHours(
        businessDaysHours: any,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            const updateResult = await this.updateActive(
                { businessDaysHours },
                userId
            );
            if (!updateResult.success) {
                return updateResult;
            }

            return {
                success: true,
                message: 'Business hours updated successfully',
                data: updateResult.data.businessDaysHours
            };
        } catch (error) {
            return {
                success: false,
                message: 'Business hours update failed',
                error: error.message
            };
        }
    }
}
