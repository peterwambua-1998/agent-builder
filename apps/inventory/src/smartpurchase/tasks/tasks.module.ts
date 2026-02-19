import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { POSystemTask } from './entities/po-system-task.entity';
import { SuggestionsModule } from '../suggestions/suggestions.module';
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';

@Module({
    imports: [
        SequelizeModule.forFeature([POSystemTask]),
        SuggestionsModule,
        PurchaseOrdersModule
    ],
    controllers: [TasksController],
    providers: [TasksService],
    exports: [TasksService]
})
export class TasksModule {}
