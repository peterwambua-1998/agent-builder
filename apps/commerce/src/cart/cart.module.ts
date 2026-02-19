import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { IntegrationsModule } from '../integrations/integrations.module';
import { AbandonedCart } from '../models/abandoned-cart.model';
import { AbandonedCartController } from './cart.controller';
import { AbandonedCartService } from './cart.service';

@Module({
    imports: [SequelizeModule.forFeature([AbandonedCart]), IntegrationsModule],
    controllers: [AbandonedCartController],
    providers: [AbandonedCartService],
    exports: [AbandonedCartService]
})
export class AbandonedCartModule {}
