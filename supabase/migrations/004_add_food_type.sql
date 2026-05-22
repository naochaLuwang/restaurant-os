-- Add food_type column for veg/non-veg classification
alter table menu_items
add column food_type text not null default 'veg' check (food_type in ('veg', 'non-veg'));
