import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ApiKeysService } from './api-keys.service';
import { ApiKeysController } from './api-keys.controller';
import { SubscriberApiKey } from './models/subscriber-api-key.model';

@Module({
    imports: [SequelizeModule.forFeature([SubscriberApiKey])],
    controllers: [ApiKeysController],
    providers: [ApiKeysService],
    exports: [ApiKeysService]
})
export class ApiKeysModule {}
