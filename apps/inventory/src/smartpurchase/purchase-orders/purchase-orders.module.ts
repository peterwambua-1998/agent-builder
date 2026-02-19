import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { PurchaseOrdersController } from './purchase-orders.controller';
import { PurchaseOrdersService } from './purchase-orders.service';
import { PurchaseOrder } from './entities/purchase-order.entity';
import { POItem } from './entities/po-item.entity';
import { POApprovalWorkflow } from './entities/po-approval-workflow.entity';
// import { CatalogClientModule } from "../catalog-client/catalog-client.module"
import { SuppliersModule } from '../suppliers/suppliers.module';

@Module({
    imports: [
        SequelizeModule.forFeature([PurchaseOrder, POItem, POApprovalWorkflow]),
        // CatalogClientModule,
        SuppliersModule
    ],
    controllers: [PurchaseOrdersController],
    providers: [PurchaseOrdersService],
    exports: [PurchaseOrdersService]
})
export class PurchaseOrdersModule {}
