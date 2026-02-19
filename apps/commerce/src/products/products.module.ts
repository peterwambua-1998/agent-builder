import { forwardRef, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { IntegrationsModule } from '../integrations/integrations.module';
import { ProductSyncService } from './product-sync.service';
import { ProductSync } from '../models/product-sync.model';
import { SyncLog } from '../models/sync-log.model';

@Module({
    imports: [
        HttpModule,
        forwardRef(() => IntegrationsModule),
        SequelizeModule.forFeature([ProductSync, SyncLog]),
        ClientsModule.register([
            {
                name: 'CATALOG_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: process.env.CATALOG_SERVICE_HOST || 'localhost',
                    port: parseInt(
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
                    port: parseInt(
                        process.env.INVENTORY_SERVICE_PORT || '3009',
                        10
                    )
                }
            }
        ])
    ],
    controllers: [ProductsController],
    providers: [ProductsService, ProductSyncService],
    exports: [ProductsService, ProductSyncService]
})
export class ProductsModule {}
