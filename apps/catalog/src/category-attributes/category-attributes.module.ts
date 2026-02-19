import { Module } from '@nestjs/common';
import { CategoryAttributesService } from './category-attributes.service';
import { CategoryAttributesController } from './category-attributes.controller';
import { ModelsModule } from '../models/models.module';

@Module({
    imports: [ModelsModule],
    controllers: [CategoryAttributesController],
    providers: [CategoryAttributesService],
    exports: [CategoryAttributesService]
})
export class CategoryAttributesModule {}
