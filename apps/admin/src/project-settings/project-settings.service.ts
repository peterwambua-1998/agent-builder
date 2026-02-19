import { Injectable } from '@nestjs/common';
import { ProjectSetting } from './models/project-setting.model';
import { CreateProjectSettingDto } from './dto/create-project-setting.dto';
import { UpdateProjectSettingDto } from './dto/update-project-setting.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ProjectSettingsService {
    constructor(
        @InjectModel(ProjectSetting)
        private readonly projectSettingModel: typeof ProjectSetting
    ) {}

    async create(
        createProjectSettingDto: CreateProjectSettingDto,
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: ProjectSetting;
        error?: string;
    }> {
        try {
            // Check if active settings already exist for this user and project
            const existingSettings = await this.projectSettingModel.findOne({
                where: { userId, projectId, isActive: true }
            });

            if (existingSettings) {
                return {
                    success: false,
                    message: 'Settings creation failed',
                    error: 'Active project settings already exist for this user and project. Please update existing settings or deactivate them first.'
                };
            }

            const settings = await this.projectSettingModel.create({
                userId,
                projectId,
                projectName:
                    createProjectSettingDto.projectName || 'My Project',
                defaultLanguage:
                    createProjectSettingDto.defaultLanguage || 'English',
                currency: createProjectSettingDto.currency || 'KES',
                timeZone:
                    createProjectSettingDto.timeZone || '(UTC+03:00) Nairobi',
                ticketNumberFormat:
                    createProjectSettingDto.ticketNumberFormat ||
                    'TIC2025-00{id}',
                employeeIdFormat:
                    createProjectSettingDto.employeeIdFormat ||
                    'EMP-{year}-{id}',
                firstDayOfWeek:
                    createProjectSettingDto.firstDayOfWeek || 'Monday',
                businessDaysHours:
                    createProjectSettingDto.businessDaysHours || {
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
                isActive: createProjectSettingDto.isActive ?? true
            } as any);

            return {
                success: true,
                message: 'Project settings created successfully',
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

    async findAll(
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: ProjectSetting[];
        error?: string;
    }> {
        try {
            const settings = await this.projectSettingModel.findAll({
                where: { userId, projectId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Project settings retrieved successfully',
                data: settings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve project settings',
                error: error.message
            };
        }
    }

    async findActive(
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            const settings = await this.projectSettingModel.findOne({
                where: { userId, projectId, isActive: true }
            });

            if (!settings) {
                // Return default settings if none exist
                const defaultSettings = {
                    projectName: 'My Project',
                    currency: 'KES',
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
                    message: 'Default project settings retrieved',
                    data: defaultSettings
                };
            }

            // Format response to match expected structure
            const formattedSettings = {
                projectName: settings.projectName,
                defaultLanguage: settings.defaultLanguage,
                timeZone: settings.timeZone,
                ticketNumberFormat: settings.ticketNumberFormat,
                employeeIdFormat: settings.employeeIdFormat,
                firstDayOfWeek: settings.firstDayOfWeek,
                businessDaysHours: settings.businessDaysHours
            };

            return {
                success: true,
                message: 'Active project settings retrieved successfully',
                data: formattedSettings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve active project settings',
                error: error.message
            };
        }
    }

    async findOne(
        id: string,
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: ProjectSetting;
        error?: string;
    }> {
        try {
            console.log('id', id);
            const settings = await this.projectSettingModel.findOne({
                where: { id, userId, projectId }
            });

            if (!settings) {
                return {
                    success: false,
                    message: 'Project settings not found',
                    error: `Project settings with ID ${id} not found for this user and project`
                };
            }

            return {
                success: true,
                message: 'Project settings retrieved successfully',
                data: settings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve project settings',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateProjectSettingDto: UpdateProjectSettingDto,
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: ProjectSetting;
        error?: string;
    }> {
        try {
            const settingsResult = await this.findOne(id, userId, projectId);
            if (!settingsResult.success) {
                return settingsResult;
            }

            const settings = settingsResult.data!;
            await settings.update(updateProjectSettingDto);

            return {
                success: true,
                message: 'Project settings updated successfully',
                data: settings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Project settings update failed',
                error: error.message
            };
        }
    }

    async updateActive(
        updateProjectSettingDto: UpdateProjectSettingDto,
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            let settings = await this.projectSettingModel.findOne({
                where: { userId, projectId, isActive: true }
            });

            if (!settings) {
                // Create new settings if none exist
                const createResult = await this.create(
                    { ...updateProjectSettingDto, projectId },
                    userId,
                    projectId
                );
                if (!createResult.success) {
                    return createResult;
                }
                settings = createResult.data!;
            } else {
                // Update existing settings
                await settings.update(updateProjectSettingDto);
            }

            // Format response to match expected structure
            const formattedSettings = {
                projectName: settings.projectName,
                defaultLanguage: settings.defaultLanguage,
                timeZone: settings.timeZone,
                ticketNumberFormat: settings.ticketNumberFormat,
                employeeIdFormat: settings.employeeIdFormat,
                firstDayOfWeek: settings.firstDayOfWeek,
                businessDaysHours: settings.businessDaysHours
            };

            return {
                success: true,
                message: 'Active project settings updated successfully',
                data: formattedSettings
            };
        } catch (error) {
            return {
                success: false,
                message: 'Active project settings update failed',
                error: error.message
            };
        }
    }

    async remove(
        id: string,
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        error?: string;
    }> {
        try {
            const settingsResult = await this.findOne(id, userId, projectId);
            if (!settingsResult.success) {
                return {
                    success: false,
                    message: 'Project settings deletion failed',
                    error: settingsResult.error
                };
            }

            await settingsResult.data!.destroy();

            return {
                success: true,
                message: 'Project settings deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Project settings deletion failed',
                error: error.message
            };
        }
    }

    async getBusinessHours(
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            console.log('Getting business hours for userId:', userId, 'projectId:', projectId);
            const activeSettings = await this.findActive(userId, projectId);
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
        userId: string,
        projectId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: any;
        error?: string;
    }> {
        try {
            const updateResult = await this.updateActive(
                { businessDaysHours },
                userId,
                projectId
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
