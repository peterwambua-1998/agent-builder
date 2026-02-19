import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateProductImageWithUploadDto } from './create-product-image-with-upload.dto';

export class UpdateProductImageWithUploadDto extends PartialType(
    OmitType(CreateProductImageWithUploadDto, ['productId'] as const)
) {}
