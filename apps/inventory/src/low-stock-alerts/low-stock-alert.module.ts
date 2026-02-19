import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { LowStockAlertsController } from './low-stock-alert.controller';
import { LowStockAlertsService } from './low-stock-alert.service';
import { LowStockAlert } from './models/low-stock-alert.model';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
    imports: [
        SequelizeModule.forFeature([LowStockAlert]),
        ConfigModule,
        ClientsModule.registerAsync([
            {
                name: 'PROJECT_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('PROJECT_SERVICE_HOST'),
                        port: configService.get('PROJECT_SERVICE_PORT') // 3006
                    }
                }),
                inject: [ConfigService]
            }
        ])
    ],
    controllers: [LowStockAlertsController],
    providers: [LowStockAlertsService],
    exports: [LowStockAlertsService]
})
export class LowStockAlertsModule {}
