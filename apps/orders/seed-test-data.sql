-- Additional test data for Postman collection
-- This script creates products, variants, and inventory for testing

-- Insert test products
INSERT INTO products (id, "projectId", name, description, sku, "basePrice", status, "userId", "createdAt", "updatedAt") 
VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440050',
    '550e8400-e29b-41d4-a716-446655440001',
    'Test Product A',
    'Sample product for API testing',
    'TEST-PROD-A',
    100.00,
    'Available',
    '550e8400-e29b-41d4-a716-446655440000',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440051',
    '550e8400-e29b-41d4-a716-446655440001',
    'Test Product B',
    'Another sample product for testing',
    'TEST-PROD-B',
    75.00,
    'Available',
    '550e8400-e29b-41d4-a716-446655440000',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Insert test product variants
INSERT INTO product_variants (id, "productId", sku, name, "priceAdjustment", status, "createdAt", "updatedAt") 
VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440100',
    '550e8400-e29b-41d4-a716-446655440050',
    'TEST-VAR-A1',
    'Test Variant A1',
    0.00,
    'Available',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440101',
    '550e8400-e29b-41d4-a716-446655440050',
    'TEST-VAR-A2',
    'Test Variant A2',
    10.00,
    'Available',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440102',
    '550e8400-e29b-41d4-a716-446655440051',
    'TEST-VAR-B1',
    'Test Variant B1',
    5.00,
    'Available',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Insert test inventory locations
INSERT INTO inventory_locations (id, name, code, address, status, "createdAt", "updatedAt") 
VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440150',
    'Main Warehouse',
    'WH-MAIN',
    '123 Warehouse Drive, Storage City, SC 12345',
    'Active',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440151',
    'Secondary Warehouse',
    'WH-SEC',
    '456 Storage Avenue, Inventory Town, IT 67890',
    'Active',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Insert test inventory stock
INSERT INTO inventory_stocks (
  id, "projectId", "variant_id", "locationId", quantity, "reservedQquantity", "minimum_quantity", "createdAt", "updatedAt"
) 
VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440200',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440100',
    '550e8400-e29b-41d4-a716-446655440150',
    100.000,
    0.000,
    10.000,
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440201',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440101',
    '550e8400-e29b-41d4-a716-446655440150',
    50.000,
    0.000,
    5.000,
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440202',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440102',
    '550e8400-e29b-41d4-a716-446655440151',
    75.000,
    0.000,
    8.000,
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Verify test data
SELECT 'Test Products:' as info, COUNT(*) as count FROM products WHERE sku LIKE 'TEST-%';
SELECT 'Test Variants:' as info, COUNT(*) as count FROM product_variants WHERE sku LIKE 'TEST-%';
SELECT 'Test Inventory:' as info, COUNT(*) as count FROM inventory_stocks WHERE "projectId" = '550e8400-e29b-41d4-a716-446655440001';
