-- Add model_url column for 3D model AR previews
alter table menu_items
add column model_url text;

-- RLS is already enabled, new column inherits existing policies
