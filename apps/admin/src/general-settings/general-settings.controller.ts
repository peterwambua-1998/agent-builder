import { Controller, UseGuards } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { GeneralSettingsService } from './general-settings.service';
import type { CreateGeneralSettingDto } from './dto/create-general-setting.dto';
import type { UpdateGeneralSettingDto } from './dto/update-general-setting.dto';
// import { JwtAuthGuard } from "apps/orders/src/users/guards/jwt-auth.guard"

@Controller()
// @UseGuards(JwtAuthGuard)
export class GeneralSettingsController {
    constructor(
        private readonly generalSettingsService: GeneralSettingsService
    ) {}

    @MessagePattern('generalsettings.create')
    async create(data: {
        createGeneralSettingDto: CreateGeneralSettingDto;
        userId: string;
    }) {
        return this.generalSettingsService.create(
            data.createGeneralSettingDto,
            data.userId
        );
    }

    @MessagePattern('generalsettings.findAll')
    async findAll(data: { userId: string }) {
        return this.generalSettingsService.findAll(data.userId);
    }

    @MessagePattern('generalsettings.findActive')
    async findActive(data: { userId: string }) {
        return this.generalSettingsService.findActive(data.userId);
    }

    @MessagePattern('generalsettings.findOne')
    async findOne(data: { id: string; userId: string }) {
        return this.generalSettingsService.findOne(data.id, data.userId);
    }

    @MessagePattern('generalsettings.update')
    async update(data: {
        id: string;
        updateGeneralSettingDto: UpdateGeneralSettingDto;
        userId: string;
    }) {
        return this.generalSettingsService.update(
            data.id,
            data.updateGeneralSettingDto,
            data.userId
        );
    }

    @MessagePattern('generalsettings.updateActive')
    async updateActive(data: {
        updateGeneralSettingDto: UpdateGeneralSettingDto;
        userId: string;
    }) {
        return this.generalSettingsService.updateActive(
            data.updateGeneralSettingDto,
            data.userId
        );
    }

    @MessagePattern('generalsettings.remove')
    async remove(data: { id: string; userId: string }) {
        return this.generalSettingsService.remove(data.id, data.userId);
    }

    @MessagePattern('generalsettings.getBusinessHours')
    async getBusinessHours(data: { userId: string }) {
        return this.generalSettingsService.getBusinessHours(data.userId);
    }

    @MessagePattern('generalsettings.updateBusinessHours')
    async updateBusinessHours(data: {
        businessDaysHours: any;
        userId: string;
    }) {
        return this.generalSettingsService.updateBusinessHours(
            data.businessDaysHours,
            data.userId
        );
    }
}
