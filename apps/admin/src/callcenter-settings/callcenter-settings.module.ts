import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CallCenterSettingsService } from './callcenter-settings.service';
import { CallCenterSettingsController } from './callcenter-settings.controller';
import { CallCenterSetting } from './models/callcenter-setting.model';

@Module({
    imports: [SequelizeModule.forFeature([CallCenterSetting])],
    controllers: [CallCenterSettingsController],
    providers: [CallCenterSettingsService],
    exports: [CallCenterSettingsService]
})
export class CallCenterSettingsModule {}
