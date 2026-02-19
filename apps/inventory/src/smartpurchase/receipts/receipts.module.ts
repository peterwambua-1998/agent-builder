import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ReceiptsController } from './receipts.controller';
import { ReceiptsService } from './receipts.service';
import { POReceipt } from './entities/po-receipt.entity';
import { POReceiptItem } from './entities/po-receipt-item.entity';
// import { CatalogClientModule } from "../catalog-client/catalog-client.module"
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';

@Module({
    imports: [
        SequelizeModule.forFeature([POReceipt, POReceiptItem]),
        // CatalogClientModule,
        PurchaseOrdersModule
    ],
    controllers: [ReceiptsController],
    providers: [ReceiptsService],
    exports: [ReceiptsService]
})
export class ReceiptsModule {}
