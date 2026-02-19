-- Seed script to create dummy clients and contacts for testing
-- This script creates sample data for development and testing purposes

-- Insert dummy projects first
INSERT INTO projects (id, name, description, status, "userId", "createdAt", "updatedAt") 
VALUES 
  ('550e8400-e29b-41d4-a716-446655440001', 'Demo Project', 'Demonstration project for order management', 'Active', '550e8400-e29b-41d4-a716-446655440000', NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440002', 'Test Project', 'Testing project for development', 'Active', '550e8400-e29b-41d4-a716-446655440000', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Insert dummy clients
INSERT INTO clients (
  id, "projectId", name, email, phone, address, status, "userId", notes, 
  "clientType", currency, "paymentTerms", "taxId", website, "createdAt", "updatedAt"
) VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440010',
    '550e8400-e29b-41d4-a716-446655440001',
    'Acme Corporation',
    'info@acmecorp.com',
    '+1-555-0123',
    '123 Business Avenue, Suite 100, Commerce City, NY 10001, USA',
    'Active',
    '550e8400-e29b-41d4-a716-446655440000',
    'Primary business client for demonstration purposes',
    'Business',
    'USD',
    'NET30',
    '123-45-6789',
    'www.acmecorp.com',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440011',
    '550e8400-e29b-41d4-a716-446655440001',
    'Global Tech Solutions',
    'contact@globaltech.com',
    '+1-555-0200',
    '456 Technology Drive, Innovation Park, CA 94025, USA',
    'Active',
    '550e8400-e29b-41d4-a716-446655440000',
    'Technology solutions provider',
    'Business',
    'USD',
    'NET15',
    '987-65-4321',
    'www.globaltech.com',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440012',
    '550e8400-e29b-41d4-a716-446655440001',
    'Retail Plus Inc',
    'orders@retailplus.com',
    '+1-555-0300',
    '789 Retail Street, Shopping District, TX 75201, USA',
    'Active',
    '550e8400-e29b-41d4-a716-446655440000',
    'Retail chain with multiple locations',
    'Business',
    'USD',
    'NET45',
    '456-78-9012',
    'www.retailplus.com',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Insert dummy contacts for Acme Corporation
INSERT INTO contacts (
  id, "clientId", name, email, phone, position, "isPrimary", notes,
  title, department, "mobilePhone", "alternateEmail", "isActive", "preferredLanguage",
  "createdAt", "updatedAt"
) VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440020',
    '550e8400-e29b-41d4-a716-446655440010',
    'John Smith',
    'john.smith@acmecorp.com',
    '+1-555-0124',
    'Account Manager',
    true,
    'Primary contact for account management and order processing',
    'Mr.',
    'Sales',
    '+1-555-0125',
    'john.smith.alt@acmecorp.com',
    true,
    'English',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440021',
    '550e8400-e29b-41d4-a716-446655440010',
    'Sarah Johnson',
    'sarah.johnson@acmecorp.com',
    '+1-555-0126',
    'Procurement Manager',
    false,
    'Secondary contact for procurement and purchasing decisions',
    'Ms.',
    'Procurement',
    '+1-555-0127',
    'sarah.johnson.alt@acmecorp.com',
    true,
    'English',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Insert dummy contacts for Global Tech Solutions
INSERT INTO contacts (
  id, "clientId", name, email, phone, position, "isPrimary", notes,
  title, department, "mobilePhone", "alternateEmail", "isActive", "preferredLanguage",
  "createdAt", "updatedAt"
) VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440022',
    '550e8400-e29b-41d4-a716-446655440011',
    'Michael Chen',
    'michael.chen@globaltech.com',
    '+1-555-0201',
    'Technical Director',
    true,
    'Primary technical contact and decision maker',
    'Dr.',
    'Engineering',
    '+1-555-0202',
    'michael.chen.alt@globaltech.com',
    true,
    'English',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440023',
    '550e8400-e29b-41d4-a716-446655440011',
    'Lisa Rodriguez',
    'lisa.rodriguez@globaltech.com',
    '+1-555-0203',
    'Operations Manager',
    false,
    'Operations and logistics coordinator',
    'Ms.',
    'Operations',
    '+1-555-0204',
    'lisa.rodriguez.alt@globaltech.com',
    true,
    'English',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Insert dummy contacts for Retail Plus Inc
INSERT INTO contacts (
  id, "clientId", name, email, phone, position, "isPrimary", notes,
  title, department, "mobilePhone", "alternateEmail", "isActive", "preferredLanguage",
  "createdAt", "updatedAt"
) VALUES 
  (
    '550e8400-e29b-41d4-a716-446655440024',
    '550e8400-e29b-41d4-a716-446655440012',
    'David Wilson',
    'david.wilson@retailplus.com',
    '+1-555-0301',
    'Purchasing Director',
    true,
    'Primary purchasing contact for all retail locations',
    'Mr.',
    'Purchasing',
    '+1-555-0302',
    'david.wilson.alt@retailplus.com',
    true,
    'English',
    NOW(),
    NOW()
  ),
  (
    '550e8400-e29b-41d4-a716-446655440025',
    '550e8400-e29b-41d4-a716-446655440012',
    'Amanda Taylor',
    'amanda.taylor@retailplus.com',
    '+1-555-0303',
    'Store Manager',
    false,
    'Regional store manager for flagship location',
    'Ms.',
    'Retail Operations',
    '+1-555-0304',
    'amanda.taylor.alt@retailplus.com',
    true,
    'English',
    NOW(),
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- Verify the data was inserted
SELECT 'Clients created:' as info, COUNT(*) as count FROM clients;
SELECT 'Contacts created:' as info, COUNT(*) as count FROM contacts;
