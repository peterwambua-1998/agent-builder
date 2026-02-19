import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { LocationsController } from './locations.controller';
import { LocationsService } from './locations.service';
import { InventoryLocation } from './models/inventory-location.model';
import { InventoryStock } from '../inventory/models/inventory-stock.model';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
    imports: [
        SequelizeModule.forFeature([InventoryLocation, InventoryStock]),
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
    controllers: [LocationsController],
    providers: [LocationsService],
    exports: [LocationsService]
})
export class LocationsModule {}
