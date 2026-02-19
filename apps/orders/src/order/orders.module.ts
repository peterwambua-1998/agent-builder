import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { ClientsService } from '../clients/clients.service';
import { ContactsService } from '../contacts/contacts.service';
import { EmailService } from '../services/email.service';
import { PdfService } from '../services/pdf.service';
import { Order } from './models/order.model';
import { OrderItem } from './models/order-item.model';
import { Invoice } from '../invoices/models/invoice.model';
import { Client } from '../clients/clients.model';
import { Contact } from '../contacts/contacts.model';
import { ContactTag } from '../contact-tags/contact-tags.model';
import { ConfigModule } from '@nestjs/config';
import { OrderTimeline } from './models/order-timeline.model';

@Module({
    imports: [
        ConfigModule.forRoot({
            envFilePath: '.env'
        }),
        SequelizeModule.forFeature([
            Order,
            OrderItem,
            Invoice,
            Client,
            Contact,
            ContactTag,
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
            },
            {
                name: 'PAYMENTS_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: 'localhost',
                    port: 3011
                }
            }
        ])
    ],
    controllers: [OrdersController],
    providers: [
        OrdersService,
        ClientsService,
        ContactsService,
        EmailService,
        PdfService
    ],
    exports: [OrdersService]
})
export class OrdersModule {}
