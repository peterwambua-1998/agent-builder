import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { JwtModule } from '@nestjs/jwt';
import { GeneralSetting } from './models/general-setting.model';
import { GeneralSettingsService } from './general-settings.service';
import { GeneralSettingsController } from './general-settings.controller';
import { DatabaseModule } from '../database/database.module';
import { ConfigModule } from '@nestjs/config';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        DatabaseModule,
        SequelizeModule.forFeature([GeneralSetting]),
        JwtModule
        // AuthModule,
    ],
    controllers: [GeneralSettingsController],
    providers: [GeneralSettingsService],
    exports: [GeneralSettingsService]
})
export class GeneralSettingsModule {}
