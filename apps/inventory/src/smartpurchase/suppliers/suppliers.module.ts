import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SuppliersController } from './suppliers.controller';
import { SuppliersService } from './suppliers.service';
import { Supplier } from './entities/supplier.entity';
import { ProductSupplier } from './entities/product-supplier.entity';
import { PurchaseOrder } from '../purchase-orders/entities/purchase-order.entity';
// import { CatalogClientModule } from "../catalog-client/catalog-client.module"

@Module({
    imports: [
        SequelizeModule.forFeature([Supplier, ProductSupplier, PurchaseOrder])
        //  CatalogClientModule
    ],
    controllers: [SuppliersController],
    providers: [SuppliersService],
    exports: [SuppliersService]
})
export class SuppliersModule {}
