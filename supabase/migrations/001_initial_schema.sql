-- Restaurant Admin Database Schema
-- Run this in Supabase SQL Editor

-- Profiles (extends auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null check (role in ('owner', 'staff')),
  created_at timestamptz default now()
);

-- Categories
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  sort_order int default 0,
  active boolean default true,
  created_at timestamptz default now()
);

-- Menu Items
create table menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete cascade,
  name text not null,
  description text,
  price decimal(10,2) not null,
  image_url text,
  dietary_tags text[] default '{}',
  available boolean default true,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Modifier Groups (e.g., "Size", "Add-ons")
create table modifier_groups (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid references menu_items(id) on delete cascade,
  name text not null,
  min_selection int default 0,
  max_selection int default 1,
  sort_order int default 0
);

-- Modifiers (e.g., "Large +$2", "Cheese +$1")
create table modifiers (
  id uuid primary key default gen_random_uuid(),
  modifier_group_id uuid references modifier_groups(id) on delete cascade,
  name text not null,
  price_adjustment decimal(10,2) default 0,
  sort_order int default 0
);

-- Tables
create table tables (
  id uuid primary key default gen_random_uuid(),
  table_number text not null,
  zone text,
  active boolean default true,
  created_at timestamptz default now()
);

-- Orders
create table orders (
  id uuid primary key default gen_random_uuid(),
  table_id uuid references tables(id),
  status text not null default 'new' check (status in ('new','preparing','served','closed','cancelled')),
  subtotal decimal(10,2) not null,
  tax decimal(10,2) not null,
  total decimal(10,2) not null,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Order Items
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  menu_item_id uuid references menu_items(id),
  quantity int not null default 1,
  unit_price decimal(10,2) not null,
  modifiers_json jsonb default '[]',
  notes text
);

-- Restaurant Settings
create table restaurant_settings (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My Restaurant',
  logo_url text,
  tax_rate decimal(5,2) not null default 0,
  currency text not null default '$',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Insert default settings
insert into restaurant_settings (name, tax_rate, currency) values ('My Restaurant', 10.00, '$');

-- Enable RLS on all tables
alter table profiles enable row level security;
alter table categories enable row level security;
alter table menu_items enable row level security;
alter table modifier_groups enable row level security;
alter table modifiers enable row level security;
alter table tables enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table restaurant_settings enable row level security;

-- RLS Policies: Authenticated users get full access (tighten later for multi-tenant)
create policy "Authenticated users can view profiles"
  on profiles for select using (auth.role() = 'authenticated');

create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

create policy "Authenticated access" on categories for all using (auth.role() = 'authenticated');
create policy "Authenticated access" on menu_items for all using (auth.role() = 'authenticated');
create policy "Authenticated access" on modifier_groups for all using (auth.role() = 'authenticated');
create policy "Authenticated access" on modifiers for all using (auth.role() = 'authenticated');
create policy "Authenticated access" on tables for all using (auth.role() = 'authenticated');
create policy "Authenticated access" on orders for all using (auth.role() = 'authenticated');
create policy "Authenticated access" on order_items for all using (auth.role() = 'authenticated');
create policy "Authenticated access" on restaurant_settings for all using (auth.role() = 'authenticated');

-- Enable realtime for orders
alter publication supabase_realtime add table orders;

-- Function to auto-update updated_at
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Trigger for orders
create trigger update_orders_updated_at
  before update on orders
  for each row
  execute function update_updated_at_column();

-- Trigger for restaurant_settings
create trigger update_settings_updated_at
  before update on restaurant_settings
  for each row
  execute function update_updated_at_column();
