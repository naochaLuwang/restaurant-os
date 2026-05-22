-- Add order_type and delivery fields to orders
ALTER TABLE orders ADD COLUMN order_type text NOT NULL DEFAULT 'walk-in' CHECK (order_type IN ('walk-in', 'takeaway', 'delivery'));
ALTER TABLE orders ADD COLUMN customer_name text;
ALTER TABLE orders ADD COLUMN customer_phone text;
ALTER TABLE orders ADD COLUMN delivery_address text;
