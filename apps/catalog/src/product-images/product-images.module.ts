import { Module } from '@nestjs/common';
import { ProductImagesService } from './product-images.service';
import { ProductImagesController } from './product-images.controller';
import { ModelsModule } from '../models/models.module';

@Module({
    imports: [ModelsModule],
    controllers: [ProductImagesController],
    providers: [ProductImagesService],
    exports: [ProductImagesService]
})
export class ProductImagesModule {}
