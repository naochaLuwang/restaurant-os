-- Add more restaurant settings columns
ALTER TABLE restaurant_settings ADD COLUMN address text;
ALTER TABLE restaurant_settings ADD COLUMN phone text;
ALTER TABLE restaurant_settings ADD COLUMN email text;
ALTER TABLE restaurant_settings ADD COLUMN website text;
ALTER TABLE restaurant_settings ADD COLUMN gst_number text;
ALTER TABLE restaurant_settings ADD COLUMN receipt_message text DEFAULT 'Thank you! Visit again!';
ALTER TABLE restaurant_settings ADD COLUMN opening_time time;
ALTER TABLE restaurant_settings ADD COLUMN closing_time time;
