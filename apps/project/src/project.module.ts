import { Module } from '@nestjs/common';
import { ProjectController } from './project.controller';
import { ProjectService } from './project.service';
import { DatabaseModule } from './database/database.module';
import { Sequelize } from 'sequelize';
import { SequelizeModule } from '@nestjs/sequelize';
import { Project } from './models/project.model';
import { ConfigModule } from '@nestjs/config';
import { ProjectHealthController } from './project-health.controller';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            envFilePath: '.env'
        }),
        DatabaseModule,
        MicroserviceLoggingModule,
        SequelizeModule.forFeature([Project, ServiceDowntime])
    ],
    controllers: [ProjectController, ProjectHealthController],
    providers: [ProjectService]
})
export class ProjectModule {}
