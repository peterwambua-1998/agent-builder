import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CallCenterSetting } from './models/callcenter-setting.model';
import { ICallCenterSetting } from './models/callcenter-setting.model';
import { CreateCallCenterSettingDto } from './dto/create-callcenter-setting.dto';
import { UpdateCallCenterSettingDto } from './dto/update-callcenter-setting.dto';

@Injectable()
export class CallCenterSettingsService {
    constructor(
        @InjectModel(CallCenterSetting)
        private callCenterSettingModel: typeof CallCenterSetting
    ) {}

    async create(
        dto: CreateCallCenterSettingDto,
        userId: string,
        projectId: string
    ): Promise<ICallCenterSetting> {
        // DTO now directly matches the model structure, simplifying creation
        const newSettings: ICallCenterSetting = {
            projectId,
            userId,
            maxWaitTime: dto.maxWaitTime,
            use24HourFormat: dto.use24HourFormat ?? true,
            welcomeMessage: dto.welcomeMessage,
            outOfOfficeMessage: dto.outOfOfficeMessage,
            notOpenYetMessage: dto.notOpenYetMessage,
            businessHours: dto.businessHours,
            stats: dto.stats
        };
        return this.callCenterSettingModel.create(newSettings);
    }

    async update(
        id: number,
        dto: UpdateCallCenterSettingDto,
        userId: string,
        projectId: string
    ): Promise<[number, CallCenterSetting[]]> {
        const existingSettings = await this.callCenterSettingModel.findOne({
            where: { id, userId, projectId }
        });

        if (!existingSettings) {
            throw new Error('Call center settings not found or unauthorized.');
        }

        // Update data directly from the flattened DTO
        const updateData: Partial<ICallCenterSetting> = {
            ...(dto.maxWaitTime !== undefined && {
                maxWaitTime: dto.maxWaitTime
            }),
            ...(dto.use24HourFormat !== undefined && {
                use24HourFormat: dto.use24HourFormat
            }),
            ...(dto.welcomeMessage !== undefined && {
                welcomeMessage: dto.welcomeMessage
            }),
            ...(dto.outOfOfficeMessage !== undefined && {
                outOfOfficeMessage: dto.outOfOfficeMessage
            }),
            ...(dto.notOpenYetMessage !== undefined && {
                notOpenYetMessage: dto.notOpenYetMessage
            }),
            ...(dto.businessHours !== undefined && {
                businessHours: dto.businessHours
            }),
            ...(dto.stats !== undefined && { stats: dto.stats })
        };

        return this.callCenterSettingModel.update(updateData, {
            where: { id, userId, projectId },
            returning: true
        });
    }

    async findOne(
        projectId: string,
        userId: string
    ): Promise<ICallCenterSetting | null> {
        return this.callCenterSettingModel.findOne({
            where: { projectId, userId }
        });
    }
}
