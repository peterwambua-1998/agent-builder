import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthCheck } from './health-check.model';
import { HealthMonitorService } from './health-monitor.service';
import { DatabaseModule } from './database.module';
import { AppService } from './health-setup.service';
import { HealthMonitorMessageController } from './health-monitor-message.controller';
import { HealthMonitorHttpController } from './health-monitor.controller';
import { ConfigModule } from '@nestjs/config';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),
        DatabaseModule, // <-- makes Sequelize available
        SequelizeModule.forFeature([HealthCheck])
    ],
    providers: [HealthMonitorService],
    controllers: [
        HealthMonitorHttpController, // HTTP REST API endpoints
        HealthMonitorMessageController // Message pattern handlers
    ],
    exports: [HealthMonitorService]
})
export class HealthMonitorModule {}
