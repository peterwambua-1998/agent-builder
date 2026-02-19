import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { PosInventorySync } from '../models/pos-inventory-sync.model';
import { PosOrderSync } from '../models/pos-order-sync.model';
import { PosProductMapping } from '../models/pos-product-mapping.model';
import { PosSyncTask } from '../models/pos-sync-task.model';
import { PosSystem } from '../models/pos-system.model';
import { SubscriberPosConfig } from '../models/subscriber-pos-config.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('POS_DB_HOST'),
                port: configService.get('POS_DB_PORT'),
                username: configService.get('POS_DB_USERNAME'),
                password: configService.get('POS_DB_PASSWORD'),
                database: configService.get('POS_DB_NAME'),
                models: [
                    PosSystem,
                    SubscriberPosConfig,
                    PosProductMapping,
                    PosOrderSync,
                    PosInventorySync,
                    PosSyncTask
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
