import { forwardRef, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Integration } from '../models/integration.model';
import { SyncLog } from '../models/sync-log.model';
import { Product } from '../models/product.model';
import { PlatformCredential } from '../models/platform-credential.model';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsService } from './integrations.service';
import { WooCommerceService } from './woocommerce/woocommerce.service';
import { ShopifyService } from './shopify/shopify.service';
import { MagentoService } from './magento/magento.service';
import { PrestaShopService } from './prestashop/prestashop.service';
import { BigCommerceService } from './bigcommerce/bigcommerce.service';
import { TikTokService } from './tiktok/tiktok.service';
import { FacebookService } from './facebook/facebook.service';
import { WhatsAppService } from './whatsapp/whatsapp.service';
import { OpenCartService } from './opencart/opencart.service';
import { WixService } from './wix/wix.service';
import { SquarespaceService } from './squarespace/squarespace.service';
import { ProductsModule } from '../products/products.module';
import { Customer } from '../models/customer.model';
import { Order } from '../models/order.model';
import { OrderItem } from '../models/order-item.model';
import { SyncSchedulerService } from '../sync/sync-scheduler.service';
import { AbandonedCart } from '../models/abandoned-cart.model';

@Module({
    imports: [
        SequelizeModule.forFeature([
            Integration,
            SyncLog,
            Product,
            Customer,
            Order,
            OrderItem,
            PlatformCredential,
            AbandonedCart
        ]),
        HttpModule,
        forwardRef(() => ProductsModule),
        ScheduleModule.forRoot(),
        EventEmitterModule.forRoot(),
        ClientsModule.register([
            {
                name: 'CATALOG_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: process.env.CATALOG_SERVICE_HOST || 'localhost',
                    port: Number.parseInt(
                        process.env.CATALOG_SERVICE_PORT || '3004',
                        10
                    )
                }
            },
            {
                name: 'INVENTORY_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: process.env.INVENTORY_SERVICE_HOST || 'localhost',
                    port: Number.parseInt(
                        process.env.INVENTORY_SERVICE_PORT || '3009',
                        10
                    )
                }
            },
            {
                name: 'LEADS_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: process.env.LEADS_SERVICE_HOST || 'localhost',
                    port: Number.parseInt(
                        process.env.LEADS_SERVICE_PORT || '3005',
                        10
                    )
                }
            },
            {
                name: 'CRM_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: process.env.CRM_SERVICE_HOST || 'localhost',
                    port: Number.parseInt(
                        process.env.CRM_SERVICE_PORT || '3003',
                        10
                    )
                }
            }
        ])
    ],
    controllers: [IntegrationsController],
    providers: [
        IntegrationsService,
        SyncSchedulerService,
        WooCommerceService,
        ShopifyService,
        MagentoService,
        PrestaShopService,
        BigCommerceService,
        TikTokService,
        FacebookService,
        WhatsAppService,
        OpenCartService,
        WixService,
        SquarespaceService
    ],
    exports: [
        IntegrationsService,
        SyncSchedulerService,
        WooCommerceService,
        ShopifyService,
        MagentoService,
        PrestaShopService,
        BigCommerceService,
        TikTokService,
        FacebookService,
        WhatsAppService,
        OpenCartService,
        WixService,
        SquarespaceService,
        ClientsModule
    ]
})
export class IntegrationsModule {}
