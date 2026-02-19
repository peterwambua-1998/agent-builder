import { Module } from '@nestjs/common';
import {
    SequelizeModule,
    type SequelizeModuleOptions
} from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { InventoryLocation } from '../locations/models/inventory-location.model';
import { InventoryStock } from '../inventory/models/inventory-stock.model';
import { StockMovement } from '../stock-movements/models/stock-movement.model';
import { LowStockAlert } from '../low-stock-alerts/models/low-stock-alert.model';
import { Supplier } from '../smartpurchase/suppliers/entities/supplier.entity';
import { POApprovalWorkflow } from '../smartpurchase/purchase-orders/entities/po-approval-workflow.entity';
import { POItem } from '../smartpurchase/purchase-orders/entities/po-item.entity';
import { PurchaseOrder } from '../smartpurchase/purchase-orders/entities/purchase-order.entity';
import { POReceiptItem } from '../smartpurchase/receipts/entities/po-receipt-item.entity';
import { POReceipt } from '../smartpurchase/receipts/entities/po-receipt.entity';
import { POSuggestion } from '../smartpurchase/suggestions/entities/po-suggestion.entity';
import { ProductSupplier } from '../smartpurchase/suppliers/entities/product-supplier.entity';
import { POSystemTask } from '../smartpurchase/tasks/entities/po-system-task.entity';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (
                configService: ConfigService
            ): SequelizeModuleOptions => ({
                dialect: 'postgres',
                host: configService.get('INVENTORY_DB_HOST'),
                port: configService.get('INVENTORY_DB_PORT'),
                username: configService.get('INVENTORY_DB_USERNAME'),
                password: configService.get('INVENTORY_DB_PASSWORD'),
                database: configService.get('INVENTORY_DB_NAME'),
                models: [
                    InventoryLocation,
                    InventoryStock,
                    StockMovement,
                    LowStockAlert,
                    Supplier,
                    ProductSupplier,
                    PurchaseOrder,
                    POItem,
                    POSuggestion,
                    POApprovalWorkflow,
                    POReceipt,
                    POReceiptItem,
                    POSystemTask
                ],
                autoLoadModels: true,
                synchronize: true,
                logging: false,
                sync: { force: false },
                define: {
                    timestamps: true
                }
            }),
            inject: [ConfigService]
        })
    ]
})
export class DatabaseModule {}
