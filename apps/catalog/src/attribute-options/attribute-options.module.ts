import { Module } from '@nestjs/common';
import { AttributeOptionsService } from './attribute-options.service';
import { AttributeOptionsController } from './attribute-options.controller';
import { ModelsModule } from '../models/models.module';

@Module({
    imports: [ModelsModule],
    controllers: [AttributeOptionsController],
    providers: [AttributeOptionsService],
    exports: [AttributeOptionsService]
})
export class AttributeOptionsModule {}
