export interface Category {
  id: string;
  name: string;
  sort_order: number;
}

export interface Modifier {
  id: string;
  name: string;
  price_adjustment: number;
  sort_order: number;
}

export interface ModifierGroup {
  id: string;
  menu_item_id: string;
  name: string;
  min_selection: number;
  max_selection: number;
  sort_order: number;
  modifiers: Modifier[];
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  food_type: string;
  dietary_tags: string[];
  available: boolean;
  sort_order: number;
  modifier_groups: ModifierGroup[];
}

export interface Table {
  id: string;
  table_number: string;
  zone: string | null;
}

export interface SelectedModifier {
  modifierId: string;
  name: string;
  priceAdjustment: number;
}

export interface CartItem {
  id: string;
  menuItem: MenuItem;
  quantity: number;
  modifiers: SelectedModifier[];
  notes: string;
}
