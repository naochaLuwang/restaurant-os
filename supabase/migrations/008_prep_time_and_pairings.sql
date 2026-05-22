-- Add prep_time to menu_items (in minutes)
ALTER TABLE menu_items ADD COLUMN prep_time int DEFAULT 15;
