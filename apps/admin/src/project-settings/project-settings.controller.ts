import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { ProjectSettingsService } from './project-settings.service';
import { CreateProjectSettingDto } from './dto/create-project-setting.dto';
import { UpdateProjectSettingDto } from './dto/update-project-setting.dto';
// import { JwtAuthGuard } from "apps/orders/src/users/guards/jwt-auth.guard"

@Controller()
// @UseGuards(JwtAuthGuard)
export class ProjectSettingsController {
    constructor(
        private readonly projectSettingsService: ProjectSettingsService
    ) {}

    @MessagePattern('projectsettings.create')
    async create(data: {
        createProjectSettingDto: CreateProjectSettingDto;
        userId: string;
        projectId: string;
    }) {
        return this.projectSettingsService.create(
            data.createProjectSettingDto,
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('projectsettings.findAll')
    async findAll(data: { userId: string; projectId: string }) {
        return this.projectSettingsService.findAll(data.userId, data.projectId);
    }

    @MessagePattern('projectsettings.findActive')
    async findActive(data: { userId: string; projectId: string }) {
        return this.projectSettingsService.findActive(
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('projectsettings.findOne')
    async findOne(data: { id: string; userId: string; projectId: string }) {
        return this.projectSettingsService.findOne(
            data.id,
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('projectsettings.update')
    async update(data: {
        id: string;
        updateProjectSettingDto: UpdateProjectSettingDto;
        userId: string;
        projectId: string;
    }) {
        return this.projectSettingsService.update(
            data.id,
            data.updateProjectSettingDto,
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('projectsettings.updateActive')
    async updateActive(data: {
        updateProjectSettingDto: UpdateProjectSettingDto;
        userId: string;
        projectId: string;
    }) {
        return this.projectSettingsService.updateActive(
            data.updateProjectSettingDto,
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('projectsettings.remove')
    async remove(data: { id: string; userId: string; projectId: string }) {
        return this.projectSettingsService.remove(
            data.id,
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('projectsettings.getBusinessHours')
    async getBusinessHours(data: { userId: string; projectId: string }) {
        return this.projectSettingsService.getBusinessHours(
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('projectsettings.updateBusinessHours')
    async updateBusinessHours(data: {
        businessDaysHours: any;
        userId: string;
        projectId: string;
    }) {
        return this.projectSettingsService.updateBusinessHours(
            data.businessDaysHours,
            data.userId,
            data.projectId
        );
    }
}
