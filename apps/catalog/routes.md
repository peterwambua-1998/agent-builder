# Catalog Service Routes

## Service Information
- **Service Name**: Catalog Service
- **Port**: 3004
- **Transport**: TCP (Microservice)
- **Base URL**: Via API Gateway at `/catalog`

---

## TCP Message Patterns (Microservice Communication)

**Note**: All message patterns use the standardized `crm.catalog.*` prefix for consistency.


## API Gateway Routes (Client Access)

### Products
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/products` | Create new product | None |
| `GET` | `/catalog/products` | Get all products | `projectId`, `status`, `limit`, `offset` |
| `GET` | `/catalog/products/:id` | Get product by ID | None |
| `PATCH` | `/catalog/products/:id` | Update product | None |
| `DELETE` | `/catalog/products/:id` | Delete product | None |

#### POST `/catalog/products` - Create Product
```json
{
  "projectId": "550e8400-e29b-41d4-a716-446655440000",
  "productCode": "PROD-001",
  "productName": "Premium Wireless Headphones",
  "description": "High-quality wireless headphones with noise cancellation",
  "shortDescription": "Premium wireless headphones",
  "brand": "TechBrand",
  "basePrice": 299.99,
  "discountPrice": 249.99,
  "weight": 250,
  "weightUnit": "grams",
  "dimensions": {
    "length": 18,
    "width": 16,
    "height": 8,
    "unit": "cm"
  },
  "productType": "electronics",
  "status": "active",
  "seoTitle": "Premium Wireless Headphones - Best Sound Quality",
  "metaDescription": "Experience premium audio with our wireless headphones",
  "categories": ["550e8400-e29b-41d4-a716-446655440001"],
  "variants": [
    {
      "sku": "PROD-001-BLACK",
      "name": "Black Color",
      "priceAdjustment": 0,
      "lowStockThreshold": 10,
      "weightAdjustment": 0,
      "isDefault": true,
      "imageUrl": "https://example.com/headphones-black.jpg",
      "status": "active",
      "attributes": []
    }
  ],
  "images": [
    {
      "imageUrl": "https://example.com/headphones-main.jpg",
      "altText": "Premium Wireless Headphones",
      "isPrimary": true
    }
  ]
}
```

### Product Variants
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/product-variants` | Create product variant | None |
| `GET` | `/catalog/product-variants` | Get all variants | `productId` |
| `GET` | `/catalog/product-variants/:id` | Get variant by ID | None |
| `PATCH` | `/catalog/product-variants/:id` | Update variant | None |
| `DELETE` | `/catalog/product-variants/:id` | Delete variant | None |
| `POST` | `/catalog/product-variants/validate` | Validate single variant | None |
| `POST` | `/catalog/product-variants/validate-multiple` | Validate multiple variants | None |

#### POST `/catalog/product-variants` - Create Product Variant
```json
{
  "productId": "550e8400-e29b-41d4-a716-446655440000",
  "sku": "PROD-001-WHITE",
  "name": "White Color",
  "priceAdjustment": 10.00,
  "lowStockThreshold": 5,
  "weightAdjustment": 0,
  "isDefault": false,
  "imageUrl": "https://example.com/headphones-white.jpg",
  "status": "active"
}
```

#### POST `/catalog/product-variants/validate` - Validate Variant
```json
{
  "productId": "550e8400-e29b-41d4-a716-446655440000",
  "sku": "PROD-001-RED",
  "name": "Red Color",
  "attributes": [
    {
      "attributeId": "550e8400-e29b-41d4-a716-446655440002",
      "value": "Red"
    }
  ]
}
```

#### POST `/catalog/product-variants/validate-multiple` - Validate Multiple Variants
```json
[
  {
    "productId": "550e8400-e29b-41d4-a716-446655440000",
    "sku": "PROD-001-BLUE",
    "name": "Blue Color",
    "attributes": [{"attributeId": "550e8400-e29b-41d4-a716-446655440002", "value": "Blue"}]
  },
  {
    "productId": "550e8400-e29b-41d4-a716-446655440000",
    "sku": "PROD-001-GREEN",
    "name": "Green Color", 
    "attributes": [{"attributeId": "550e8400-e29b-41d4-a716-446655440002", "value": "Green"}]
  }
]
```

### Product Images
| Method | Path | Purpose | File Upload |
|--------|------|---------|-------------|
| `POST` | `/catalog/product-images/upload` | Upload image file | Yes (`file`) |
| `POST` | `/catalog/product-images/with-upload` | Create image with upload | Yes (`file`) |
| `POST` | `/catalog/product-images` | Create image record | No |
| `GET` | `/catalog/product-images` | Get all images | `productId`, `variantId` |
| `GET` | `/catalog/product-images/:id` | Get image by ID | None |
| `PATCH` | `/catalog/product-images/:id/with-upload` | Update image with file | Yes (`file`) |
| `PATCH` | `/catalog/product-images/:id` | Update image record | No |
| `DELETE` | `/catalog/product-images/:id` | Delete image | No |

#### POST `/catalog/product-images/upload` - Upload Image File
```bash
# Form-data upload
curl -X POST \
  -H "Authorization: Bearer <jwt_token>" \
  -F "file=@image.jpg" \
  /catalog/product-images/upload
```

#### POST `/catalog/product-images/with-upload` - Create Image with Upload
```bash
# Form-data with metadata
curl -X POST \
  -H "Authorization: Bearer <jwt_token>" \
  -F "file=@product-image.jpg" \
  -F "productId=550e8400-e29b-41d4-a716-446655440000" \
  -F "altText=Product main image" \
  -F "sortOrder=1" \
  -F "isPrimary=true" \
  /catalog/product-images/with-upload
```

#### POST `/catalog/product-images` - Create Image Record
```json
{
  "productId": "550e8400-e29b-41d4-a716-446655440000",
  "variantId": "550e8400-e29b-41d4-a716-446655440001",
  "imageUrl": "https://example.com/uploaded-image.jpg",
  "altText": "Product variant image",
  "sortOrder": 2,
  "isPrimary": false
}
```

### Attributes
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/attributes` | Create attribute | None |
| `GET` | `/catalog/attributes` | Get all attributes | `projectId`, `groupId` |
| `GET` | `/catalog/attributes/:id` | Get attribute by ID | None |
| `PATCH` | `/catalog/attributes/:id` | Update attribute | None |
| `DELETE` | `/catalog/attributes/:id` | Delete attribute | None |

#### POST `/catalog/attributes` - Create Attribute
```json
{
  "projectId": "550e8400-e29b-41d4-a716-446655440000",
  "groupId": "550e8400-e29b-41d4-a716-446655440001",
  "attributeName": "color",
  "displayName": "Color",
  "type": "select",
  "description": "Product color options",
  "isRequired": true,
  "isFilterable": true,
  "isComparable": true,
  "isVisibleOnFrontend": true,
  "displayOrder": 1
}
```

### Attribute Groups
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/attribute-groups` | Create attribute group | None |
| `GET` | `/catalog/attribute-groups` | Get all groups | `projectId` |
| `GET` | `/catalog/attribute-groups/:id` | Get group by ID | None |
| `PATCH` | `/catalog/attribute-groups/:id` | Update group | None |
| `DELETE` | `/catalog/attribute-groups/:id` | Delete group | None |

#### POST `/catalog/attribute-groups` - Create Attribute Group
```json
{
  "projectId": "550e8400-e29b-41d4-a716-446655440000",
  "attributeGroupName": "Product Specifications",
  "description": "Technical specifications for products",
  "isRequired": false,
  "displayOrder": 1
}
```

### Attribute Options
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/attribute-options` | Create attribute option | None |
| `GET` | `/catalog/attribute-options` | Get all options | `attributeId` |
| `GET` | `/catalog/attribute-options/:id` | Get option by ID | None |
| `PATCH` | `/catalog/attribute-options/:id` | Update option | None |
| `DELETE` | `/catalog/attribute-options/:id` | Delete option | None |

#### POST `/catalog/attribute-options` - Create Attribute Option
```json
{
  "attributeId": "550e8400-e29b-41d4-a716-446655440002",
  "optionValue": "Red",
  "displayName": "Red",
  "description": "Red color option",
  "colorCode": "#FF0000",
  "sortOrder": 1,
  "isActive": true
}
```

### Categories
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/categories` | Create category | None |
| `GET` | `/catalog/categories` | Get all categories | `projectId`, `parentId`, `level` |
| `GET` | `/catalog/categories/tree` | Get category tree | `projectId` |
| `GET` | `/catalog/categories/:id` | Get category by ID | None |
| `PATCH` | `/catalog/categories/:id` | Update category | None |
| `DELETE` | `/catalog/categories/:id` | Delete category | None |

#### POST `/catalog/categories` - Create Category
```json
{
  "categoryName": "Electronics",
  "projectId": "550e8400-e29b-41d4-a716-446655440000",
  "parentId": null,
  "level": 1,
  "slug": "electronics",
  "description": "Electronic devices and accessories",
  "imageUrl": "https://example.com/categories/electronics.jpg",
  "metaTitle": "Electronics - Latest Gadgets and Devices",
  "metaDescription": "Explore our wide range of electronic devices",
  "isActive": true
}
```

### Category Attributes
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/category-attributes` | Create category-attribute link | None |
| `GET` | `/catalog/category-attributes` | Get all links | `categoryId`, `attributeId` |
| `GET` | `/catalog/category-attributes/:id` | Get link by ID | None |
| `PATCH` | `/catalog/category-attributes/:id` | Update link | None |
| `DELETE` | `/catalog/category-attributes/:id` | Delete link | None |

#### POST `/catalog/category-attributes` - Create Category-Attribute Link
```json
{
  "categoryId": "550e8400-e29b-41d4-a716-446655440003",
  "attributeId": "550e8400-e29b-41d4-a716-446655440002",
  "isRequired": true,
  "displayOrder": 1,
  "isFilterable": true
}
```

### Variant Attribute Values
| Method | Path | Purpose | Query Parameters |
|--------|------|---------|------------------|
| `POST` | `/catalog/variant-attribute-values` | Create variant attribute value | None |
| `GET` | `/catalog/variant-attribute-values` | Get all values | `variantId`, `attributeId` |
| `GET` | `/catalog/variant-attribute-values/:id` | Get value by ID | None |
| `PATCH` | `/catalog/variant-attribute-values/:id` | Update value | None |
| `DELETE` | `/catalog/variant-attribute-values/:id` | Delete value | None |

#### POST `/catalog/variant-attribute-values` - Create Variant Attribute Value
```json
{
  "variantId": "550e8400-e29b-41d4-a716-446655440004",
  "attributeId": "550e8400-e29b-41d4-a716-446655440002",
  "value": "Black",
  "displayValue": "Midnight Black",
  "sortOrder": 1
}
```

---

## Authentication

### JWT Auth Guard
- **Applied to**: All API Gateway routes
- **Purpose**: Validates user authentication
- **Provides**: `userId` from JWT token

### Request Headers
- **Authorization**: `Bearer <jwt_token>` (Required for all routes)

---

## Request/Response Format

### Standard Request Body Structure
```json
{
  "dto": {
    // Entity-specific fields
  },
  "userId": "string",
  "projectId": "string"
}
```

### Standard Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data
  },
  "count": 123 // For list operations
}
```

### Standard Error Response
```json
{
  "success": false,
  "message": "Operation failed",
  "error": "Detailed error message"
}
```

---

## File Upload Support

### Supported Image Formats
- JPEG/JPG
- PNG
- GIF
- WebP

### Upload Endpoints
- `/catalog/product-images/upload` - Direct file upload
- `/catalog/product-images/with-upload` - File upload with metadata
- `/catalog/product-images/:id/with-upload` - Update with file upload

### Upload Configuration
- **Field Name**: `file`
- **Max File Size**: Not specified (depends on gateway configuration)
- **Multiple Files**: No (single file per request)

---

## Entity Relationships

### Core Entities
- **Product**: Main product entity
- **ProductVariant**: Product variations (size, color, etc.)
- **ProductImage**: Product/variant images
- **Category**: Hierarchical product categories
- **Attribute**: Product properties (color, size, material)
- **AttributeGroup**: Logical grouping of attributes
- **AttributeOption**: Predefined attribute values
- **VariantAttributeValue**: Specific attribute values for variants
- **CategoryAttribute**: Links categories to required attributes

### Hierarchy Structure
```
Project
   Products
      ProductVariants
         ProductImages
         VariantAttributeValues
      ProductImages
   Categories (Tree Structure)
      Sub Category
   AttributeGroups
      Attributes
          AttributeOptions
```

---

## Query Parameters

### Common Filters
- **projectId**: Filter by project
- **status**: Filter by status (for products)
- **limit**: Pagination limit
- **offset**: Pagination offset
- **parentId**: Filter by parent (for categories)
- **level**: Filter by hierarchy level (for categories)

### Entity-Specific Filters
- **productId**: Filter by product (variants, images)
- **variantId**: Filter by variant (images, attribute values)
- **categoryId**: Filter by category (category attributes)
- **attributeId**: Filter by attribute (options, category attributes, variant values)
- **groupId**: Filter by group (attributes)

---

## Validation & Business Rules

### Product Variants
- Validation endpoints ensure unique attribute combinations
- Multiple variant validation for bulk operations
- Automatic conflict detection

### Categories
- Hierarchical structure validation
- Parent-child relationship integrity
- Tree structure maintenance

### Attributes
- Group membership validation
- Option value constraints
- Type-based validation rules

---

## Error Handling

### Common Error Types
- **400 Bad Request**: Invalid input data, validation errors
- **401 Unauthorized**: Missing or invalid JWT token
- **404 Not Found**: Entity not found
- **409 Conflict**: Unique constraint violations
- **500 Internal Server Error**: Server-side errors

