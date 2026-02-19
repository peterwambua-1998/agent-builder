import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { PreferencesService } from './preferences.service';
import { PreferencesController } from './preferences.controller';
import { SubscriberPreference } from '../subscribers/models/subscriber-preference.model';

@Module({
    imports: [SequelizeModule.forFeature([SubscriberPreference])],
    controllers: [PreferencesController],
    providers: [PreferencesService],
    exports: [PreferencesService]
})
export class PreferencesModule {}
