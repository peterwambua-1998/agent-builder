import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize'; // ✅ Import SequelizeModule

// import { PosServiceController } from './pos-service.controller';

import { PosProductMappingController } from './controllers/pos-product-mapping.controller';
import { PosSyncTaskController } from './controllers/pos-sync-task.controller';
import { PosSystemController } from './controllers/pos-system.controller';
import { SubscriberPosConfigController } from './controllers/subscriber-pos-config.controller';

import { PosSystemService } from './services/pos-system.service';
import { SubscriberPosConfigService } from './services/subscriber-pos-config.service';
import { PosProductMappingService } from './services/pos-product-mapping.service';
import { PosSyncTaskService } from './services/pos-sync-task.service';

import { PosSystem } from './models/pos-system.model';
import { SubscriberPosConfig } from './models/subscriber-pos-config.model';
import { PosProductMapping } from './models/pos-product-mapping.model';
import { PosSyncTask } from './models/pos-sync-task.model';
import { PosOrderSync } from './models/pos-order-sync.model';
import { PosInventorySync } from './models/pos-inventory-sync.model';
import { DatabaseModule } from './database/database.module';
import { PosInventorySyncController } from './controllers/pos-inventory-sync.controller';
import { PosOrderSyncController } from './controllers/pos-order-sync.controller';
import { PosInventorySyncService } from './services/pos-inventory-sync.service';
import { PosOrderSyncService } from './services/pos-order-sync.service';
import { PosHealthController } from './pos-health.controller';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),

        DatabaseModule,
        MicroserviceLoggingModule,
        SequelizeModule.forFeature([
            PosSystem,
            SubscriberPosConfig,
            PosProductMapping,
            PosOrderSync,
            PosInventorySync,
            PosSyncTask,
            ServiceDowntime
        ])
    ],
    controllers: [
        // PosServiceController,
        SubscriberPosConfigController,
        PosSystemController,
        PosProductMappingController,
        PosSyncTaskController,
        PosInventorySyncController,
        PosOrderSyncController,
        PosHealthController
    ],
    providers: [
        PosSystemService,
        SubscriberPosConfigService,
        PosProductMappingService,
        PosSyncTaskService,
        PosInventorySyncService,
        PosOrderSyncService
    ],
    exports: [
        PosSystemService,
        SubscriberPosConfigService,
        PosProductMappingService,
        PosSyncTaskService,
        PosInventorySyncService,
        PosOrderSyncService
    ]
})
export class PosModule {}
