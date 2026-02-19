import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { InvoicesService } from './invoices.service';
import { InvoicesController } from './invoices.controller';
import { Invoice } from './models/invoice.model';
import { Client } from '../clients/clients.model';
import { Contact } from '../contacts/contacts.model';
import { Order } from '../order/models/order.model';
import { OrderItem } from '../order/models/order-item.model';
import { OrdersModule } from '../order/orders.module';
import { OrderTimeline } from '../order/models/order-timeline.model';

@Module({
    imports: [
        SequelizeModule.forFeature([
            Invoice,
            Client,
            Contact,
            Order,
            OrderItem,
            OrderTimeline
        ]),
        OrdersModule
    ],
    controllers: [InvoicesController],
    providers: [InvoicesService],
    exports: [InvoicesService]
})
export class InvoicesModule {}
