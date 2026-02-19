import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { OrdersController } from './orders.controller';
import { Order } from '../models/order.model';
import { OrderItem } from '../models/order-item.model';
import { Customer } from '../models/customer.model';
import { IntegrationsModule } from '../integrations/integrations.module';
import { OrdersService } from './orders.service';

@Module({
    imports: [
        SequelizeModule.forFeature([Order, OrderItem, Customer]),
        IntegrationsModule
    ],
    controllers: [OrdersController],
    providers: [OrdersService],
    exports: [OrdersService]
})
export class OrdersModule {}
