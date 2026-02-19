import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ScheduleEventService } from './service';
import { ScheduleEventController } from './controller';
import { ScheduleEventProcessor } from './processor';
import { ScheduledEventModel } from './models';
import { BullModule } from '@nestjs/bullmq';
import { TikTokModule } from '../tiktok/tiktok-module';
import { DatabaseModule } from '../database/database.module';
import { GoogleModule } from '../google/google.module';

@Module({
    imports: [
        DatabaseModule,
        SequelizeModule.forFeature([ScheduledEventModel]),
        BullModule.forRoot({
            connection: {
                host: process.env.REDIS_HOST || 'localhost',
                port: 6379
            }
        }),
        BullModule.registerQueue({
            name: 'schedule-event-queue'
        }),
        TikTokModule,
        GoogleModule
    ],
    providers: [ScheduleEventService, ScheduleEventProcessor],
    controllers: [ScheduleEventController],
    exports: [ScheduleEventService, DatabaseModule]
})
export class ScheduleEventModule {}
