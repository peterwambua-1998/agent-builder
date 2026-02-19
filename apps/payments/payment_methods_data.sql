-- Enable the extension if needed (run this first if gen_random_uuid() is not available)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Insert supported payment methods
INSERT INTO payment_methods (id, name, code, description, "logoUrl", "isDigital", "createdAt", "updatedAt") VALUES
(gen_random_uuid(), 'mpesa', 'mpesa-1', 'Payments done through mpesa.', CONCAT(COALESCE(current_setting('app.server_url', true), 'http://localhost:3000'), '/uploads/system-images/stripe.png'), true, NOW(), NOW()),
(gen_random_uuid(), 'stripe', 'stripe-1', 'Payments done through Stripe.', CONCAT(COALESCE(current_setting('app.server_url', true), 'http://localhost:3000'), '/uploads/system-images/stripe.png'), true, NOW(), NOW()),
(gen_random_uuid(), 'paypal', 'paypal-1', 'Payments done through PayPal.', CONCAT(COALESCE(current_setting('app.server_url', true), 'http://localhost:3000'), '/uploads/system-images/paypal.png'), true, NOW(), NOW()),
(gen_random_uuid(), 'paystack', 'paystack-1', 'Payments done through Paystack.', CONCAT(COALESCE(current_setting('app.server_url', true), 'http://localhost:3000'), '/uploads/system-images/paystack.png'), true, NOW(), NOW()),
(gen_random_uuid(), 'cash', 'cash', 'Payments done through cash.', CONCAT(COALESCE(current_setting('app.server_url', true), 'http://localhost:3000'), '/uploads/system-images/paystack.png'), true, NOW(), NOW()),
(gen_random_uuid(), 'bank transfer', 'bank-transfer', 'Payments done through bank transfer.', CONCAT(COALESCE(current_setting('app.server_url', true), 'http://localhost:3000'), '/uploads/system-images/paystack.png'), true, NOW(), NOW());