import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { EmailSettingsController } from './EmailSettingsController';
import { EmailSettingsService } from './EmailSettingsService';

@Module({
    imports: [
        HttpModule.register({
            timeout: 5000,
            maxRedirects: 5
        }),
        ConfigModule
    ],
    controllers: [EmailSettingsController],
    providers: [EmailSettingsService],
    exports: [EmailSettingsService]
})
export class EmailSettingsModule {}
