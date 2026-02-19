import { Module } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { ClientsController } from './clients.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { Client } from './clients.model';
import { Contact } from '../contacts/contacts.model';
import { Order } from '../order/models/order.model';
import { OrderItem } from '../order/models/order-item.model';
import { Invoice } from '../invoices/models/invoice.model';
import { ContactTag } from '../contact-tags/contact-tags.model';
import {
    ClientsModule as ClientModule,
    Transport
} from '@nestjs/microservices';

@Module({
    imports: [
        ClientModule.register([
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
        ]),
        SequelizeModule.forFeature([
            Order,
            OrderItem,
            Invoice,
            Client,
            Contact,
            ContactTag
        ])
    ],
    controllers: [ClientsController],
    providers: [ClientsService]
})
export class ClientsModule {}
