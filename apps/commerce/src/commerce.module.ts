import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommerceController } from './commerce.controller';
import { CommerceService } from './commerce.service';
import { DatabaseModule } from './database/database.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { ProductsModule } from './products/products.module';
import { OrdersModule } from './orders/orders.module';
import { InventoryModule } from './inventory/inventory.module';
import { AbandonedCartModule } from './cart/cart.module';
import { CommerceHealthController } from './commerce-health.controller';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env', isGlobal: true }),
        MicroserviceLoggingModule,
        DatabaseModule,
        IntegrationsModule,
        ProductsModule,
        OrdersModule,
        InventoryModule,
        AbandonedCartModule
    ],
    controllers: [CommerceController, CommerceHealthController],
    providers: [CommerceService]
})
export class CommerceModule {}
