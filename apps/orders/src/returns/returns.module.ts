import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ReturnsService } from './returns.service';
import { ReturnsController } from './returns.controller';
import { Return } from './models/return.model';
import { ReturnItem } from './models/return-item.model';
import { Order } from '../order/models/order.model';
import { OrderItem } from '../order/models/order-item.model';
import { Product } from 'apps/catalog/src/models/product.model';
import { ProductVariant } from 'apps/catalog/src/models/product-variant.model';
import { ProductImage } from 'apps/catalog/src/models/product-image.model';
import { ProductCategory } from 'apps/catalog/src/models/product-category.model';
import { OrderTimeline } from '../order/models/order-timeline.model';

@Module({
    imports: [
        SequelizeModule.forFeature([
            Return,
            ReturnItem,
            Order,
            OrderItem,
            OrderTimeline
        ]),
        ClientsModule.register([
            {
                name: 'CATALOG_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: 'localhost',
                    port: 3004
                }
            },
            {
                name: 'INVENTORY_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: 'localhost',
                    port: 3009
                }
            }
        ])
    ],
    controllers: [ReturnsController],
    providers: [ReturnsService],
    exports: [ReturnsService]
})
export class ReturnsModule {}
