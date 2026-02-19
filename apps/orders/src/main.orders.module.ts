import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { ClientsModule } from './clients/clients.module';
import { ContactsModule } from './contacts/contacts.module';
import { ClientDocumentsModule } from './client-documents/client-documents.module';
import { ClientNotesModule } from './client-notes/client-notes.module';
import { TagsModule } from './tags/tags.module';
import { ContactTagsModule } from './contact-tags/contact-tags.module';
import { InvoicesModule } from './invoices/invoices.module';
import { ReturnsModule } from './returns/returns.module';
import { OrdersModule } from './order/orders.module';
import { SequelizeModule } from '@nestjs/sequelize';
import { OrdersHealthController } from './orders-health.controller';
import { Order } from './order/models/order.model';
import { OrderItem } from './order/models/order-item.model';
import { Invoice } from './invoices/models/invoice.model';
import { Return } from './returns/models/return.model';
import { ReturnItem } from './returns/models/return-item.model';
import { Client } from './clients/clients.model';
import { Contact } from './contacts/contacts.model';
import { ClientDocument } from './client-documents/client-documents.model';
import { ClientNote } from './client-notes/client-notes.model';
import { Tag } from './tags/tags.model';
import { ContactTag } from './contact-tags/contact-tags.model';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            envFilePath: '.env'
        }),
        DatabaseModule,
        MicroserviceLoggingModule,
        OrdersModule,
        ClientsModule,
        ContactsModule,
        ClientDocumentsModule,
        ClientNotesModule,
        TagsModule,
        ContactTagsModule,
        InvoicesModule,
        ReturnsModule,
        SequelizeModule.forFeature([
            Order,
            OrderItem,
            Invoice,
            Return,
            ReturnItem,
            Client,
            Contact,
            ClientDocument,
            ClientNote,
            Tag,
            ContactTag
        ])
    ],
    controllers: [OrdersHealthController]
})
export class MainOrdersModule {}
