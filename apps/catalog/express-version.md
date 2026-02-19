
# PRODUCT CREATION
- the code below is previous verion

```javascript
 createProduct: async (req, res) => {
    const {
      projectId,
      productCode,
      name,
      description,
      shortDescription,
      brand,
      basePrice,
      discountPrice,
      weight,
      weightUnit,
      dimensions,
      productType,
      status,
      seoTitle,
      metaDescription,
      categories,
      variants,
      images
    } = req.body;

    try {


      // Generate a slug from the name
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      // Check if productCode already exists
      const existingProduct = await Product.findOne({
        where: { productCode }
      });

      if (existingProduct) {
        return res.status(400).json({
          success: false,
          message: 'Product code already exists'
        });
      }


      // Create the product
      const newProduct = await Product.create({
        userId: req.user.id,
        projectId,
        productCode,
        name,
        slug,
        description,
        shortDescription,
        brand,
        basePrice,
        discountPrice,
        weight,
        weightUnit: weightUnit || 'kg',
        dimensions: dimensions || null,
        productType: productType || 'physical',
        status: status || 'Available',
        seoTitle,
        metaDescription
      });

      // Handle categories if provided
      if (categories && Array.isArray(categories) && categories.length > 0) {
        const productCategories = categories.map(categoryId => ({
          productId: newProduct.id,
          categoryId,
          isPrimary: categories[0] === categoryId // First category is primary
        }));

        await ProductCategory.bulkCreate(productCategories);
      }

      // Handle product variants if provided
      if (variants && Array.isArray(variants) && variants.length > 0) {
        for (const variant of variants) {
          const variantId = uuidv4();


          // Create the variant
          const createdVariant = await ProductVariant.create({
            id: variantId,  // Explicitly set the ID
            productId: newProduct.id,
            sku: variant.sku,
            name: variant.name,
            priceAdjustment: variant.priceAdjustment || 0,
            lowStockThreshold: variant.lowStockThreshold || 5,
            weightAdjustment: variant.weightAdjustment || 0,
            isDefault: variant.isDefault || false,
            imageUrl: variant.imageUrl,
            status: variant.status || 'active'
          });

          const alert = await LowStockAlert.create({
            variantId: variantId,
            threshold: variant.lowStockThreshold || 5,
            active: true,
            notification_email: "pwambua25@gmail.com",
            notification_sent: false
          });


          // Handle variant attribute values if provided
          if (variant.attributes && Array.isArray(variant.attributes) && variant.attributes.length > 0) {
            const variantAttributes = variant.attributes.map(attr => {
              const attributeValue = {
                id: uuidv4(),
                variantId: createdVariant.id,
                attributeId: attr.attributeId,
                textValue: attr.textValue || null,
                numberValue: attr.numberValue || null,
                booleanValue: attr.booleanValue === true ? true : attr.booleanValue === false ? false : null,
                dateValue: attr.dateValue || null
              };

              // Only add attributeOptionId if it's not empty
              if (attr.attributeOptionId && attr.attributeOptionId.trim() !== '') {
                attributeValue.attributeOptionId = attr.attributeOptionId;
              }

              return attributeValue;
            });

            await VariantAttributeValue.bulkCreate(variantAttributes);
          }
        }
      } else {
        // Create a default variant if none provided
        await ProductVariant.create({
          productId: newProduct.id,
          sku: productCode,
          name: 'Default',
          priceAdjustment: 0,
          lowStockThreshold: 5,
          weightAdjustment: 0,
          isDefault: true,
          status: 'active'
        });
      }

      // TODO CORRECT PRODUCTS
      // Handle product images if provided
      if (images && Array.isArray(images) && images.length > 0) {
        const productImages = images.map((image, index) => ({
          productId: newProduct.id,
          // variantId: image.variantId || null,
          imageUrl: image.imageUrl,
          altText: image.altText || name,
          sortOrder: index,
          isPrimary: index === 0 // First image is primary
        }));

        await ProductImage.bulkCreate(productImages);
      }

      // Fetch the complete product with all relations
      const completeProduct = await Product.findByPk(newProduct.id, {
        include: [
          ProductImage,
          {
            model: ProductVariant,
            include: [
              {
                model: VariantAttributeValue,
                include: [Attribute, AttributeOption]
              }
            ]
          },
          {
            model: Category,
            through: ProductCategory
          }
        ]
      });

      return res.status(201).json({
        success: true,
        data: completeProduct,
        message: 'Product created successfully'
      });
    } catch (error) {
      console.error('Error creating product:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create product',
        error: error.message
      });
    }
  },