import { Module } from '@nestjs/common';
import { SequelizeModule, SequelizeModuleOptions } from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Product } from '../src/models/product.model';
import { ProductVariant } from '../src/models/product-variant.model';
import { ProductImage } from '../src/models/product-image.model';
import { Category } from '../src/models/category.model';
import { ProductCategory } from '../src/models/product-category.model';
import { Attribute } from '../src/models/attribute.model';
import { AttributeGroup } from '../src/models/attribute-group.model';
import { AttributeOption } from '../src/models/attribute-option.model';
import { VariantAttributeValue } from '../src/models/variant-attribute-value.model';
import { CategoryAttribute } from '../src/models/category-attribute.model';
import { ProductSlot } from '../src/models/product-slot.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (
                configService: ConfigService
            ): SequelizeModuleOptions => {
                const config = {
                    dialect: 'postgres' as const,
                    host: configService.get('CATALOG_DB_HOST'),
                    port: configService.get('CATALOG_DB_PORT'),
                    username: configService.get('CATALOG_DB_USERNAME'),
                    password: configService.get('CATALOG_DB_PASSWORD'),
                    database: configService.get('CATALOG_DB_NAME'),
                    models: [
                        Product,
                        ProductVariant,
                        ProductImage,
                        Category,
                        ProductCategory,
                        Attribute,
                        AttributeGroup,
                        AttributeOption,
                        VariantAttributeValue,
                        CategoryAttribute,
                        ProductSlot
                    ],
                    autoLoadModels: true,
                    synchronize: true,
                    sync: { alter: false },
                    logging: false,
                    define: {
                        timestamps: true
                    }
                };

                console.log('Catalog Database Config:', {
                    host: config.host,
                    port: config.port,
                    username: config.username,
                    database: config.database,
                    password: config.password ? '***' : 'undefined'
                });

                return config;
            },
            inject: [ConfigService]
        })
    ]
})
export class DatabaseModule {}
