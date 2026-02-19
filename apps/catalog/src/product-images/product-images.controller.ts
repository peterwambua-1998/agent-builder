import { Controller, BadRequestException } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ProductImagesService } from './product-images.service';
import type { CreateProductImageDto } from './dto/create-product-image.dto';
import type { UpdateProductImageDto } from './dto/update-product-image.dto';
import type { CreateProductImageWithUploadDto } from './dto/create-product-image-with-upload.dto';
import type { UpdateProductImageWithUploadDto } from './dto/update-product-image-with-upload.dto';

@Controller()
export class ProductImagesController {
    constructor(private readonly productImagesService: ProductImagesService) {}

    @MessagePattern('crm.catalog.upload_image')
    async uploadImage(@Payload() data: { file: any }) {
        if (!data.file) {
            throw new BadRequestException('No file provided');
        }
        return this.productImagesService.uploadImage(data.file);
    }

    @MessagePattern('crm.catalog.create_product_image_with_upload')
    async createWithUpload(
        @Payload()
        data: {
            file: any;
            createProductImageWithUploadDto: CreateProductImageWithUploadDto;
        }
    ) {
        if (!data.file) {
            throw new BadRequestException('No file provided');
        }
        return this.productImagesService.createWithUpload(
            data.file,
            data.createProductImageWithUploadDto
        );
    }

    @MessagePattern('crm.catalog.create_product_image')
    create(@Payload() createProductImageDto: CreateProductImageDto) {
        return this.productImagesService.create(createProductImageDto);
    }

    @MessagePattern('crm.catalog.get_all_product_images')
    findAll(@Payload() query: { productId?: string; variantId?: string }) {
        return this.productImagesService.findAll(
            query.productId,
            query.variantId
        );
    }

    @MessagePattern('crm.catalog.get_product_image_by_id')
    findOne(@Payload() id: string) {
        return this.productImagesService.findOne(id);
    }

    @MessagePattern('crm.catalog.update_product_image_with_upload')
    async updateWithUpload(
        @Payload()
        data: {
            id: string;
            file: any;
            updateProductImageWithUploadDto: UpdateProductImageWithUploadDto;
        }
    ) {
        if (!data.file) {
            throw new BadRequestException('No file provided');
        }
        return this.productImagesService.updateWithUpload(
            data.id,
            data.file,
            data.updateProductImageWithUploadDto
        );
    }

    @MessagePattern('crm.catalog.update_product_image')
    update(
        @Payload()
        data: {
            id: string;
            updateProductImageDto: UpdateProductImageDto;
        }
    ) {
        return this.productImagesService.update(
            data.id,
            data.updateProductImageDto
        );
    }

    @MessagePattern('crm.catalog.delete_product_image')
    remove(@Payload() id: string) {
        return this.productImagesService.remove(id);
    }
}
