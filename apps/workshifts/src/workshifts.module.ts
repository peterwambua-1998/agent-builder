import { Module } from '@nestjs/common';
import { WorkshiftsController } from './workshifts.controller';
import { WorkshiftsService } from './workshifts.service';
import { ShiftsModule } from './shifts/shifts.module';
import { DatabaseModule } from './database/database.module';
import { ConfigModule } from '@nestjs/config';
import { WorkShiftsHealthController } from './workshifts-health.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        DatabaseModule,
        MicroserviceLoggingModule,
        ShiftsModule,
        SequelizeModule.forFeature([ServiceDowntime]),
        ClientsModule.register([
            {
                name: 'ADMIN_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3012 }
            }
        ])
    ],
    controllers: [WorkshiftsController, WorkShiftsHealthController],
    providers: [WorkshiftsService]
})
export class WorkshiftsModule {}
