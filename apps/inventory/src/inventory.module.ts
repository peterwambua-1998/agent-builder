import { Module } from '@nestjs/common';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { LocationsModule } from './locations/locations.module';
import { InventoryStockModule } from './inventory/inventory-stock.module';
import { StockMovementsModule } from './stock-movements/stock-movements.module';
import { LowStockAlertsModule } from './low-stock-alerts/low-stock-alert.module';
import { SuppliersModule } from './smartpurchase/suppliers/suppliers.module';
import { PurchaseOrdersModule } from './smartpurchase/purchase-orders/purchase-orders.module';
import { ReceiptsModule } from './smartpurchase/receipts/receipts.module';
import { SuggestionsModule } from './smartpurchase/suggestions/suggestions.module';
import { TasksModule } from './smartpurchase/tasks/tasks.module';
import { InventorynHealthController } from './inventory-health.controller';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { SequelizeModule } from '@nestjs/sequelize';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            envFilePath: '.env'
        }),
        DatabaseModule,
        MicroserviceLoggingModule,
        LocationsModule,
        InventoryStockModule,
        StockMovementsModule,
        LowStockAlertsModule,
        SuppliersModule,
        PurchaseOrdersModule,
        ReceiptsModule,
        SuggestionsModule,
        TasksModule,
        SequelizeModule.forFeature([ServiceDowntime])
    ],
    controllers: [InventoryController, InventorynHealthController],
    providers: [InventoryService]
})
export class InventoryModule {}
