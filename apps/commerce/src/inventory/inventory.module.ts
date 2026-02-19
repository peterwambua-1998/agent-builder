import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { IntegrationsModule } from '../integrations/integrations.module';
import { InventoryStock } from '../models/inventory-stock.model';
import { Product } from '../models/product.model';
import { StockAdjustment } from '../models/stock-adjustment.model';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

@Module({
    imports: [
        SequelizeModule.forFeature([InventoryStock, StockAdjustment, Product]),
        IntegrationsModule
    ],
    controllers: [InventoryController],
    providers: [InventoryService],
    exports: [InventoryService]
})
export class InventoryModule {}
