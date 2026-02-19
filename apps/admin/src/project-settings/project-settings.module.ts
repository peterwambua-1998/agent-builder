import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { JwtModule } from '@nestjs/jwt';
import { ProjectSetting } from './models/project-setting.model';
import { ProjectSettingsService } from './project-settings.service';
import { ProjectSettingsController } from './project-settings.controller';
import { DatabaseModule } from '../database/database.module';
import { ConfigModule } from '@nestjs/config';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        DatabaseModule,
        SequelizeModule.forFeature([ProjectSetting]),
        JwtModule
        // AuthModule,
    ],
    controllers: [ProjectSettingsController],
    providers: [ProjectSettingsService],
    exports: [ProjectSettingsService]
})
export class ProjectSettingsModule {}
