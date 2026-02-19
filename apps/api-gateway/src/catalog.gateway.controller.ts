import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    Inject,
    ParseUUIDPipe,
    ParseIntPipe,
    UseInterceptors,
    UploadedFile,
    BadRequestException,
    UseGuards
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { User, UserId } from './decorators/user.decorator';

@Controller()
@UseGuards(JwtAuthGuard)
export class CatalogGatewayController {
    constructor(
        @Inject('CATALOG_SERVICE') private catalogClient: ClientProxy
    ) {}

    // ===== PRODUCTS ENDPOINTS =====
    @Post('catalog/products')
    async createProduct(
        @Body() createProductDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = createProductDto;
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_product', {
                dto,
                projectId,
                userId
            })
        );
    }

    @Get('catalog/products/all/:projectId')
    async getAllProducts(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_products', {
                projectId,
                userId
            })
        );
    }

    @Get('catalog/products')
    async getProducts(
        @UserId() userId: string,
        @Query('projectId') projectId?: string,
        @Query('status') status?: string,
        @Query('limit') limit?: number,
        @Query('offset') offset?: number,
        @Query('category') category?: string
    ) {
        console.log('peter');

        const query = {
            projectId,
            status: status != 'undefined' ? status : undefined,
            category: category != 'undefined' ? category : undefined,
            limit: limit ? Number(limit) : undefined,
            offset: offset ? Number(offset) : undefined
        };

        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_products', {
                projectId,
                query,
                userId
            })
        );
    }

    @Get('catalog/products/:id')
    async getProduct(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_product_by_id', id)
        );
    }

    @Patch('catalog/products/:id')
    async updateProduct(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateProductDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_product', {
                id,
                updateProductDto,
                userId
            })
        );
    }

    @Delete('catalog/products/:id')
    async deleteProduct(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_product', {
                id,
                userId
            })
        );
    }

    // ===== PRODUCT VARIANTS ENDPOINTS =====
    @Post('catalog/product-variants')
    async createProductVariant(
        @Body() createProductVariantDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_product_variant', {
                dto: createProductVariantDto,
                userId
            })
        );
    }

    @Get('catalog/product-variants')
    async getProductVariants(
        @UserId() userId: string,
        @Query('productId') productId?: string
    ) {
        const query = { productId };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_product_variants', {
                query,
                userId
            })
        );
    }

    @Get('catalog/product-variants/:id')
    async getProductVariant(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_product_variant_by_id', {
                id,
                userId
            })
        );
    }

    @Patch('catalog/product-variants/:id')
    async updateProductVariant(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateProductVariantDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_product_variant', {
                id,
                updateDto: updateProductVariantDto,
                userId
            })
        );
    }

    @Delete('catalog/product-variants/:id')
    async deleteProductVariant(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_product_variant', {
                id,
                userId
            })
        );
    }

    @Post('catalog/product-variants/validate')
    async validateProductVariant(
        @Body() variantData: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.validate_product_variant', {
                variantData,
                userId
            })
        );
    }

    @Post('catalog/product-variants/validate-multiple')
    async validateMultipleVariants(
        @Body() variantDataArray: any[],
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.validate_multiple_variants', {
                variantDataArray,
                userId
            })
        );
    }

    // ===== PRODUCT IMAGES ENDPOINTS =====
    @Post('catalog/product-images/upload')
    @UseInterceptors(FileInterceptor('image'))
    async uploadImage(@UploadedFile() file: Express.Multer.File) {
        if (!file) {
            throw new BadRequestException('No file provided');
        }

        const fileData = {
            buffer: file.buffer,
            filename: file.filename,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size
        };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.upload_image', {
                file: fileData
            })
        );
    }

    @Post('catalog/product-images/with-upload')
    @UseInterceptors(FileInterceptor('file'))
    async createProductImageWithUpload(
        @UploadedFile() file: Express.Multer.File,
        @Body() createProductImageWithUploadDto: any,
        @UserId() userId: string
    ) {
        if (!file) {
            throw new BadRequestException('No file provided');
        }
        const fileData = {
            buffer: file.buffer,
            filename: file.filename,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size
        };
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.create_product_image_with_upload',
                {
                    file: fileData,
                    dto: createProductImageWithUploadDto,
                    userId
                }
            )
        );
    }

    @Post('catalog/product-images')
    async createProductImage(
        @Body() createProductImageDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_product_image', {
                dto: createProductImageDto,
                userId
            })
        );
    }

    @Get('catalog/product-images')
    async getProductImages(
        @Query('productId') productId?: string,
        @Query('variantId') variantId?: string,
        @UserId() userId?: string
    ) {
        const query = { productId, variantId };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_product_images', {
                query,
                userId
            })
        );
    }

    @Get('catalog/product-images/:id')
    async getProductImage(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_product_image_by_id', {
                id,
                userId
            })
        );
    }

    @Patch('catalog/product-images/:id/with-upload')
    @UseInterceptors(FileInterceptor('file'))
    async updateProductImageWithUpload(
        @Param('id', ParseUUIDPipe) id: string,
        @UploadedFile() file: Express.Multer.File,
        @Body() updateProductImageWithUploadDto: any,
        @UserId() userId: string
    ) {
        if (!file) {
            throw new BadRequestException('No file provided');
        }
        const fileData = {
            buffer: file.buffer,
            filename: file.filename,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size
        };
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.update_product_image_with_upload',
                {
                    id,
                    file: fileData,
                    updateDto: updateProductImageWithUploadDto,
                    userId
                }
            )
        );
    }

    @Patch('catalog/product-images/:id')
    async updateProductImage(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateProductImageDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_product_image', {
                id,
                updateDto: updateProductImageDto,
                userId
            })
        );
    }

    @Delete('catalog/product-images/:id')
    async deleteProductImage(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_product_image', {
                id,
                userId
            })
        );
    }

    // ===== VARIANT ATTRIBUTE VALUES ENDPOINTS =====
    @Post('catalog/variant-attribute-values')
    async createVariantAttributeValue(
        @Body() createVariantAttributeValueDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.create_variant_attribute_value',
                {
                    dto: createVariantAttributeValueDto,
                    userId
                }
            )
        );
    }

    @Get('catalog/variant-attribute-values')
    async getVariantAttributeValues(
        @Query('variantId') variantId?: string,
        @Query('attributeId') attributeId?: string,
        @UserId() userId?: string
    ) {
        const query = { variantId, attributeId };
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.get_all_variant_attribute_values',
                {
                    query,
                    userId
                }
            )
        );
    }

    @Get('catalog/variant-attribute-values/:id')
    async getVariantAttributeValue(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.get_variant_attribute_value_by_id',
                {
                    id,
                    userId
                }
            )
        );
    }

    @Patch('catalog/variant-attribute-values/:id')
    async updateVariantAttributeValue(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateVariantAttributeValueDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.update_variant_attribute_value',
                {
                    id,
                    updateVariantAttributeValueDto,
                    userId
                }
            )
        );
    }

    @Delete('catalog/variant-attribute-values/:id')
    async deleteVariantAttributeValue(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.delete_variant_attribute_value',
                {
                    id,
                    userId
                }
            )
        );
    }

    // ===== ATTRIBUTES ENDPOINTS =====
    @Post('catalog/attributes')
    async createAttribute(
        @Body() createAttributeDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_attribute', {
                dto: createAttributeDto,
                userId
            })
        );
    }

    @Get('catalog/attributes')
    async getAttributes(
        @UserId() userId: string,
        @Query('projectId') projectId?: string,
        @Query('groupId') groupId?: string
    ) {
        const query = { projectId, groupId };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_attributes', {
                query,
                userId
            })
        );
    }

    @Get('catalog/attributes/:id')
    async getAttribute(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_attribute_by_id', {
                id,
                userId
            })
        );
    }

    @Patch('catalog/attributes/:id')
    async updateAttribute(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateAttributeDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_attribute', {
                id,
                updateDto: updateAttributeDto,
                userId
            })
        );
    }

    @Delete('catalog/attributes/:id')
    async deleteAttribute(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_attribute', {
                id,
                userId
            })
        );
    }

    // ===== ATTRIBUTE GROUPS ENDPOINTS =====
    @Post('catalog/attribute-groups')
    async createAttributeGroup(
        @Body() createAttributeGroupDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_attribute_group', {
                dto: createAttributeGroupDto,
                userId
            })
        );
    }

    @Get('catalog/attribute-groups')
    async getAttributeGroups(
        @UserId() userId: string,
        @Query('projectId') projectId?: string
    ) {
        const query = { projectId };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_attribute_groups', {
                query,
                userId
            })
        );
    }

    @Get('catalog/attribute-groups/:id')
    async getAttributeGroup(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_attribute_group_by_id', {
                id,
                userId
            })
        );
    }

    @Patch('catalog/attribute-groups/:id')
    async updateAttributeGroup(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateAttributeGroupDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_attribute_group', {
                id,
                updateDto: updateAttributeGroupDto,
                userId
            })
        );
    }

    @Delete('catalog/attribute-groups/:id')
    async deleteAttributeGroup(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_attribute_group', {
                id,
                userId
            })
        );
    }

    // ===== ATTRIBUTE OPTIONS ENDPOINTS =====
    @Post('catalog/attribute-options')
    async createAttributeOption(
        @Body() createAttributeOptionDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_attribute_option', {
                dto: createAttributeOptionDto,
                userId
            })
        );
    }

    @Get('catalog/attribute-options')
    async getAttributeOptions(
        @UserId() userId: string,
        @Query('attributeId') attributeId?: string
    ) {
        const query = { attributeId };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_attribute_options', {
                query,
                userId
            })
        );
    }

    @Get('catalog/attribute-options/:id')
    async getAttributeOption(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_attribute_option_by_id', {
                id,
                userId
            })
        );
    }

    @Patch('catalog/attribute-options/:id')
    async updateAttributeOption(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateAttributeOptionDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_attribute_option', {
                id,
                updateDto: updateAttributeOptionDto,
                userId
            })
        );
    }

    @Delete('catalog/attribute-options/:id')
    async deleteAttributeOption(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_attribute_option', {
                id,
                userId
            })
        );
    }

    // ===== CATEGORIES ENDPOINTS =====
    @Post('catalog/categories')
    async createCategory(
        @Body() createCategoryDto: any,
        @UserId() userId: string
    ) {
        const dto = {
            ...createCategoryDto,
            userId
        };
        console.log('create dara', dto);

        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_category', { dto })
        );
    }

    @Get('catalog/categories')
    async getCategories(
        @UserId() userId: string,
        @Query('projectId') projectId?: string,
        @Query('parentId') parentId?: string,
        @Query('level', new ParseIntPipe({ optional: true })) level?: number
    ) {
        const query = { projectId, parentId, level };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_categories', {
                query,
                userId
            })
        );
    }

    @Get('catalog/categories/tree')
    async getCategoryTree(
        @UserId() userId: string,
        @Query('projectId') projectId?: string
    ) {
        const query = { projectId };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_category_tree', {
                query,
                userId
            })
        );
    }

    @Get('catalog/categories/:id')
    async getCategory(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_category_by_id', {
                id,
                userId
            })
        );
    }

    @Patch('catalog/categories/:id')
    async updateCategory(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateCategoryDto: any,
        @UserId() userId: string
    ) {
        updateCategoryDto.userId = userId;
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_category', {
                id,
                updateDto: updateCategoryDto
            })
        );
    }

    @Delete('catalog/categories/:id')
    async deleteCategory(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_category', {
                id,
                userId
            })
        );
    }

    // ===== CATEGORY ATTRIBUTES ENDPOINTS =====
    @Post('catalog/category-attributes')
    async createCategoryAttribute(
        @Body() createCategoryAttributeDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.create_category_attribute', {
                dto: createCategoryAttributeDto,
                userId
            })
        );
    }

    @Get('catalog/category-attributes')
    async getCategoryAttributes(
        @UserId() userId: string,
        @Query('categoryId') categoryId?: string,
        @Query('attributeId') attributeId?: string
    ) {
        const query = { categoryId, attributeId };
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.get_all_category_attributes', {
                query,
                userId
            })
        );
    }

    @Get('catalog/category-attributes/:id')
    async getCategoryAttribute(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send(
                'crm.catalog.get_category_attribute_by_id',
                {
                    id,
                    userId
                }
            )
        );
    }

    @Patch('catalog/category-attributes/:id')
    async updateCategoryAttribute(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateCategoryAttributeDto: any,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.update_category_attribute', {
                id,
                updateDto: updateCategoryAttributeDto,
                userId
            })
        );
    }

    @Delete('catalog/category-attributes/:id')
    async deleteCategoryAttribute(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.delete_category_attribute', {
                id,
                userId
            })
        );
    }

    @Get('catalog/slots/:slotId/availability')
    async checkSlotAvailability(@Param('slotId') slotId: string) {
        return await firstValueFrom(
            this.catalogClient.send('crm.catalog.check_slot_availability', {
                slotId
            })
        );
    }
}
