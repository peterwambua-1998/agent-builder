import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { InventoryStockController } from './inventory-stock.controller';
import { InventoryStockService } from './inventory-stock.service';
import { InventoryStock } from './models/inventory-stock.model';
import { LocationsModule } from '../locations/locations.module';
import { StockMovementsModule } from '../stock-movements/stock-movements.module';
import { LowStockAlertsModule } from '../low-stock-alerts/low-stock-alert.module';
import { InventoryLocation } from '../locations/models/inventory-location.model';
import { StockMovement } from '../stock-movements/models/stock-movement.model';
import { LowStockAlert } from '../low-stock-alerts/models/low-stock-alert.model';
import { CatalogServiceClient } from '../catalog.client.service';

@Module({
    imports: [
        SequelizeModule.forFeature([
            InventoryStock,
            InventoryLocation,
            StockMovement,
            LowStockAlert
        ]),
        ClientsModule.registerAsync([
            {
                name: 'CATALOG_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('CATALOG_SERVICE_HOST'),
                        port: configService.get('CATALOG_SERVICE_PORT') // 3004
                    }
                }),
                inject: [ConfigService]
            },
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
        ]),
        LocationsModule,
        StockMovementsModule,
        LowStockAlertsModule
    ],
    controllers: [InventoryStockController],
    providers: [
        InventoryStockService,
        CatalogServiceClient // Add this to providers
    ],
    exports: [InventoryStockService]
})
export class InventoryStockModule {}
