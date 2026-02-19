import { Module } from '@nestjs/common';
import { ProductVariantsService } from './product-variants.service';
import { ProductVariantsController } from './product-variants.controller';
import { ModelsModule } from '../models/models.module';

@Module({
    imports: [ModelsModule],
    controllers: [ProductVariantsController],
    providers: [ProductVariantsService],
    exports: [ProductVariantsService]
})
export class ProductVariantsModule {}
