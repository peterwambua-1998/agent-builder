import { Module } from '@nestjs/common';
import { VariantAttributeValuesService } from './variant-attribute-values.service';
import { VariantAttributeValuesController } from './variant-attribute-values.controller';
import { ModelsModule } from '../models/models.module';

@Module({
    imports: [ModelsModule],
    controllers: [VariantAttributeValuesController],
    providers: [VariantAttributeValuesService],
    exports: [VariantAttributeValuesService]
})
export class VariantAttributeValuesModule {}
