-- Add discount and payment columns to orders
ALTER TABLE orders ADD COLUMN discount_type text CHECK (discount_type IN ('flat', 'percent'));
ALTER TABLE orders ADD COLUMN discount_value decimal(10,2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN payment_method text CHECK (payment_method IN ('cash', 'card', 'upi', 'other'));
ALTER TABLE orders ADD COLUMN paid_amount decimal(10,2);
