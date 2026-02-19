import { Module } from '@nestjs/common';
import { CrmController } from './crm.controller';
import { CrmService } from './crm.service';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { DatabaseModule } from './database/database.module';
import { LeadsModule } from './leads/leads.module';
import { CrmHealthController } from './crm-health.controller';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: ['.env', '.env.local']
        }),
        EventEmitterModule.forRoot(),
        ScheduleModule.forRoot(),
        ClientsModule.registerAsync([
            {
                name: 'AUTH_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('AUTH_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('AUTH_SERVICE_PORT') || 3001
                    }
                }),
                inject: [ConfigService]
            }
        ]),

        ClientsModule.register([
            {
                name: 'ADMIN_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3012 }
            }
        ]),

        DatabaseModule,
        MicroserviceLoggingModule,
        LeadsModule
    ],
    controllers: [CrmController, CrmHealthController],
    providers: [CrmService]
})
export class CrmModule {}
