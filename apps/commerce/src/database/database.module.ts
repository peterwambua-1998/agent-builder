import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';

// Models
import { Integration } from '../models/integration.model';
import { Product } from '../models/product.model';
import { ProductVariant } from '../models/product-variant.model';
import { ProductImage } from '../models/product-image.model';
import { ProductCategory } from '../models/product-category.model';
import { Order } from '../models/order.model';
import { OrderItem } from '../models/order-item.model';
import { Customer } from '../models/customer.model';
import { InventoryLocation } from '../models/inventory-location.model';
import { InventoryStock } from '../models/inventory-stock.model';
import { StockAdjustment } from '../models/stock-adjustment.model';
import { SyncLog } from '../models/sync-log.model';
import { FieldMapping } from '../models/field-mapping.model';
import { SyncRule } from '../models/sync-rule.model';
import { PlatformCredential } from '../models/platform-credential.model';
import { WebhookEvent } from '../models/webhook-event.model';
import { ProductSync } from '../models/product-sync.model';
import { AbandonedCart } from '../models/abandoned-cart.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('COMMERCE_DB_HOST'),
                port: configService.get('COMMERCE_DB_PORT'),
                username: configService.get('COMMERCE_DB_USERNAME'),
                password: configService.get('COMMERCE_DB_PASSWORD'),
                database: configService.get('COMMERCE_DB_NAME'),
                models: [
                    Integration,
                    Product,
                    ProductVariant,
                    ProductImage,
                    ProductCategory,
                    Order,
                    OrderItem,
                    Customer,
                    InventoryLocation,
                    InventoryStock,
                    StockAdjustment,
                    SyncLog,
                    FieldMapping,
                    SyncRule,
                    PlatformCredential,
                    WebhookEvent,
                    ProductSync,
                    AbandonedCart
                ],
                autoLoadModels: true,
                synchronize: true,
                logging: false
            }),
            inject: [ConfigService]
        })
    ]
})
export class DatabaseModule {}
