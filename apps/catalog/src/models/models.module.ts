import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Product } from './product.model';
import { ProductVariant } from './product-variant.model';
import { ProductImage } from './product-image.model';
import { Category } from './category.model';
import { ProductCategory } from './product-category.model';
import { Attribute } from './attribute.model';
import { AttributeGroup } from './attribute-group.model';
import { AttributeOption } from './attribute-option.model';
import { VariantAttributeValue } from './variant-attribute-value.model';
import { CategoryAttribute } from './category-attribute.model';
import { ProductSlot } from './product-slot.model';

@Module({
    imports: [
        SequelizeModule.forFeature([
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
        ])
    ],
    exports: [SequelizeModule]
})
export class ModelsModule {}
