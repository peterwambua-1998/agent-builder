import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { VariantAttributeValuesService } from './variant-attribute-values.service';
import type { CreateVariantAttributeValueDto } from './dto/create-variant-attribute-value.dto';
import type { UpdateVariantAttributeValueDto } from './dto/update-variant-attribute-value.dto';

@Controller()
export class VariantAttributeValuesController {
    constructor(
        private readonly variantAttributeValuesService: VariantAttributeValuesService
    ) {}

    @MessagePattern('crm.catalog.create_variant_attribute_value')
    create(
        @Payload()
        createVariantAttributeValueDto: CreateVariantAttributeValueDto
    ) {
        return this.variantAttributeValuesService.create(
            createVariantAttributeValueDto
        );
    }

    @MessagePattern('crm.catalog.get_all_variant_attribute_values')
    findAll(@Payload() query: { variantId?: string; attributeId?: string }) {
        return this.variantAttributeValuesService.findAll(
            query.variantId,
            query.attributeId
        );
    }

    @MessagePattern('crm.catalog.get_variant_attribute_value_by_id')
    findOne(@Payload() id: string) {
        return this.variantAttributeValuesService.findOne(id);
    }

    @MessagePattern('crm.catalog.update_variant_attribute_value')
    update(
        @Payload()
        data: {
            id: string;
            updateVariantAttributeValueDto: UpdateVariantAttributeValueDto;
        }
    ) {
        return this.variantAttributeValuesService.update(
            data.id,
            data.updateVariantAttributeValueDto
        );
    }

    @MessagePattern('crm.catalog.delete_variant_attribute_value')
    remove(@Payload() id: string) {
        return this.variantAttributeValuesService.remove(id);
    }
}
