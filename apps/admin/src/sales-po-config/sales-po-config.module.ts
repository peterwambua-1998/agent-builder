import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SalesShipping } from './models/sales-shipping.model';
import { SalesTax } from './models/sales-tax.model';
import { SalesDiscount } from './models/sales-discount.model';
import { POShipping } from './models/po-shipping.model';
import { POTax } from './models/po-tax.model';
import { PODiscount } from './models/po-discount.model';
import { SalesShippingService } from './services/sales-shipping.service';
import { SalesTaxService } from './services/sales-tax.service';
import { SalesDiscountService } from './services/sales-discount.service';
import { POShippingService } from './services/po-shipping.service';
import { POTaxService } from './services/po-tax.service';
import { PODiscountService } from './services/po-discount.service';
import { SalesShippingController } from './controllers/sales-shipping.controller';
import { SalesTaxController } from './controllers/sales-tax.controller';
import { SalesDiscountController } from './controllers/sales-discount.controller';
import { POShippingController } from './controllers/po-shipping.controller';
import { POTaxController } from './controllers/po-tax.controller';
import { PODiscountController } from './controllers/po-discount.controller';

@Module({
    imports: [
        SequelizeModule.forFeature([
            SalesShipping,
            SalesTax,
            SalesDiscount,
            POShipping,
            POTax,
            PODiscount
        ])
    ],
    controllers: [
        SalesShippingController,
        SalesTaxController,
        SalesDiscountController,
        POShippingController,
        POTaxController,
        PODiscountController
    ],
    providers: [
        SalesShippingService,
        SalesTaxService,
        SalesDiscountService,
        POShippingService,
        POTaxService,
        PODiscountService
    ],
    exports: [
        SalesShippingService,
        SalesTaxService,
        SalesDiscountService,
        POShippingService,
        POTaxService,
        PODiscountService
    ]
})
export class SalesPoConfigModule {}
