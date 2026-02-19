import { Module } from '@nestjs/common';
import {
    SequelizeModule,
    type SequelizeModuleOptions
} from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Order } from '../order/models/order.model';
import { OrderItem } from '../order/models/order-item.model';
import { Invoice } from '../invoices/models/invoice.model';
import { Return } from '../returns/models/return.model';
import { ReturnItem } from '../returns/models/return-item.model';
import { Client } from '../clients/clients.model';
import { Contact } from '../contacts/contacts.model';
import { ClientDocument } from '../client-documents/client-documents.model';
import { ClientNote } from '../client-notes/client-notes.model';
import { Tag } from '../tags/tags.model';
import { ContactTag } from '../contact-tags/contact-tags.model';
import { DatabaseSyncService } from './database-sync.service';
import { OrderTimeline } from '../order/models/order-timeline.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: async (
                configService: ConfigService
            ): Promise<SequelizeModuleOptions> => {
                const config = {
                    dialect: 'postgres' as const,
                    host: configService.get('ORDERS_DB_HOST'),
                    port: configService.get('ORDERS_DB_PORT'),
                    username: configService.get('ORDERS_DB_USERNAME'),
                    password: configService.get('ORDERS_DB_PASSWORD'),
                    database: configService.get('ORDERS_DB_NAME'),
                    models: [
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
                        ContactTag,
                        OrderTimeline
                    ],
                    autoLoadModels: true,
                    synchronize: true,
                    logging: false,
                    sync: { alter: true },
                    define: {
                        timestamps: true
                    },
                    pool: {
                        max: 5,
                        min: 0,
                        acquire: 30000,
                        idle: 10000
                    }
                };

                console.log('Orders Database Config:', {
                    host: config.host,
                    port: config.port,
                    username: config.username,
                    database: config.database,
                    password: config.password ? '***' : 'undefined'
                });

                return config as any;
            },
            inject: [ConfigService]
        })
    ],
    providers: [DatabaseSyncService],
    exports: [SequelizeModule, DatabaseSyncService]
})
export class DatabaseModule {}
