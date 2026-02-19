import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ProductVariantsService } from './product-variants.service';
import type { CreateProductVariantDto } from './dto/create-product-variant.dto';
import type { UpdateProductVariantDto } from './dto/update-product-variant.dto';

@Controller()
export class ProductVariantsController {
    private readonly logger = new Logger(ProductVariantsController.name);

    constructor(
        private readonly productVariantsService: ProductVariantsService
    ) {}

    @MessagePattern('crm.catalog.create_product_variant')
    create(@Payload() createProductVariantDto: CreateProductVariantDto) {
        return this.productVariantsService.create(createProductVariantDto);
    }

    @MessagePattern('crm.catalog.get_all_product_variants')
    findAll(@Payload() query: { productId?: string }) {
        return this.productVariantsService.findAll(query.productId);
    }

    @MessagePattern('crm.catalog.get_product_variant_by_id')
    findOne(@Payload() id: string) {
        return this.productVariantsService.findOne(id);
    }

    @MessagePattern('crm.catalog.update_product_variant')
    update(
        @Payload()
        data: {
            id: string;
            updateProductVariantDto: UpdateProductVariantDto;
        }
    ) {
        return this.productVariantsService.update(
            data.id,
            data.updateProductVariantDto
        );
    }

    @MessagePattern('crm.catalog.delete_product_variant')
    remove(@Payload() id: string) {
        return this.productVariantsService.remove(id);
    }

    // ✅ ADD THESE NEW VALIDATION PATTERNS
    @MessagePattern('crm.catalog.validate_product_variant')
    async validateVariant(@Payload() data: { variantId: string }) {
        console.log('payload crm');

        try {
            const variant = await this.productVariantsService.findOne(
                data.variantId
            );
            return {
                exists: !!variant,
                valid: true,
                variantId: data.variantId
            };
        } catch (error) {
            return {
                exists: false,
                valid: false,
                variantId: data.variantId,
                error: error.message
            };
        }
    }

    @MessagePattern('crm.catalog.validate_multiple_variants')
    async validateMultipleVariants(@Payload() data: { variantIds: string[] }) {
        try {
            const results = await Promise.all(
                data.variantIds.map(async (variantId) => {
                    try {
                        const variant =
                            await this.productVariantsService.findOne(
                                variantId
                            );
                        return {
                            variantId,
                            exists: !!variant,
                            valid: true
                        };
                    } catch (error) {
                        return {
                            variantId,
                            exists: false,
                            valid: false,
                            error: error.message
                        };
                    }
                })
            );
            return { results, success: true };
        } catch (error) {
            return {
                results: [],
                success: false,
                error: error.message
            };
        }
    }

    @MessagePattern('crm.catalog.get_multiple_variants')
    async getMultipleVariants(@Payload() data: { variantIds: string[] }) {
        try {
            const variants = await Promise.all(
                data.variantIds.map(async (variantId) => {
                    try {
                        const variant =
                            await this.productVariantsService.findOne(
                                variantId
                            );
                        return variant;
                    } catch (error) {
                        this.logger.error(
                            `Failed to get variant ${variantId}:`,
                            error
                        );
                        return null;
                    }
                })
            );

            // Filter out null values
            const validVariants = variants.filter((v) => v !== null);

            return {
                variants: validVariants,
                success: true
            };
        } catch (error) {
            return {
                variants: [],
                success: false,
                error: error.message
            };
        }
    }
}
