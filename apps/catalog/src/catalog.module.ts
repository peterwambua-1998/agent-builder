import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '../database/database.module';
import { ProductsModule } from './products/products.module';
import { ModelsModule } from './models/models.module';
import { ProductVariantsModule } from './product-variants/product-variants.module';
import { ProductImagesModule } from './product-images/product-images.module';
import { AttributeGroupsModule } from './attribute-groups/attribute-groups.module';
import { VariantAttributeValuesModule } from './variant-attribute-values/variant-attribute-values.module';
import { CategoryAttributesModule } from './category-attributes/category-attributes.module';
import { CategoriesModule } from './categories/categories.module';
import { AttributesModule } from './attributes/attributes.module';
import { AttributeOptionsModule } from './attribute-options/attribute-options.module';
import { CatalogHealthController } from './catalog-health.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';
// import { CatalogController } from './catalog.controller';
// import { CatalogService } from './catalog.service';

@Module({
    imports: [
        ConfigModule.forRoot({
            envFilePath: '.env'
        }),
         MicroserviceLoggingModule,
        DatabaseModule,
        ModelsModule,
        ProductsModule,
        ProductVariantsModule,
        ProductImagesModule,
        AttributesModule,
        AttributeGroupsModule,
        AttributeOptionsModule,
        VariantAttributeValuesModule,
        CategoriesModule,
        CategoryAttributesModule,
        SequelizeModule.forFeature([ServiceDowntime])
    ],
    controllers: [CatalogHealthController]
    // providers: [CatalogService],
})
export class CatalogModule {}
