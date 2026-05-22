"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { CategoryForm } from "@/components/menu/category-form";
import { ItemForm } from "@/components/menu/item-form";
import { ItemCard } from "@/components/menu/item-card";
import { type CategoryFormValues, type MenuItemFormValues } from "@/lib/validations/menu";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";

interface Category {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  active: boolean;
}

interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  model_url: string | null;
  dietary_tags: string[];
  available: boolean;
  sort_order: number;
}

export default function MenuPage() {
  const supabase = createClient();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const [catResult, itemResult] = await Promise.all([
      supabase.from("categories").select("*").order("sort_order"),
      supabase.from("menu_items").select("*").order("sort_order"),
    ]);

    if (catResult.data) setCategories(catResult.data);
    if (itemResult.data) setItems(itemResult.data);
    setLoading(false);
  }

  async function handleCreateCategory(data: CategoryFormValues) {
    const { error } = await supabase.from("categories").insert(data);
    if (error) { toast.error(error.message); return; }
    toast.success("Category created");
    fetchData();
  }

  async function handleUpdateCategory(data: CategoryFormValues) {
    if (!editingCategory) return;
    const { error } = await supabase.from("categories").update(data).eq("id", editingCategory.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Category updated");
    setEditingCategory(null);
    fetchData();
  }

  async function handleDeleteCategory(id: string) {
    if (!confirm("Delete this category and all its items?")) return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Category deleted");
    fetchData();
  }

  async function handleCreateItem(data: MenuItemFormValues) {
    const { error } = await supabase.from("menu_items").insert(data);
    if (error) { toast.error(error.message); return; }
    toast.success("Item created");
    fetchData();
  }

  async function handleUpdateItem(data: MenuItemFormValues) {
    if (!editingItem) return;

    const { deleteMenuFile } = await import("@/lib/storage");

    // Delete old image from storage if it changed
    if (editingItem.image_url && editingItem.image_url !== data.image_url) {
      deleteMenuFile(editingItem.image_url).catch(console.error);
    }
    // Delete old model from storage if it changed
    if (editingItem.model_url && editingItem.model_url !== data.model_url) {
      deleteMenuFile(editingItem.model_url).catch(console.error);
    }

    const { error } = await supabase.from("menu_items").update(data).eq("id", editingItem.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Item updated");
    setEditingItem(null);
    fetchData();
  }

  async function handleDeleteItem(item: MenuItem) {
    if (!confirm(`Delete "${item.name}"?`)) return;

    const { deleteMenuFile } = await import("@/lib/storage");

    // Clean up storage files
    if (item.image_url) deleteMenuFile(item.image_url).catch(console.error);
    if (item.model_url) deleteMenuFile(item.model_url).catch(console.error);

    const { error } = await supabase.from("menu_items").delete().eq("id", item.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Item deleted");
    fetchData();
  }

  async function handleToggleAvailability(id: string, available: boolean) {
    const { error } = await supabase.from("menu_items").update({ available }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    setItems(items.map((item) => (item.id === id ? { ...item, available } : item)));
  }

  function toggleCategory(categoryId: string) {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  }

  function getCategoryItems(categoryId: string) {
    return items.filter((item) => item.category_id === categoryId);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          Loading menu...
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-5 lg:p-6 xl:p-8 space-y-6">
      <div className="flex items-center justify-end animate-fade-slide-up">
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => { setEditingCategory(null); setCategoryFormOpen(true); }}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Category
          </Button>
          <Button
            onClick={() => { setEditingItem(null); setSelectedCategoryId(""); setItemFormOpen(true); }}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Item
          </Button>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <UtensilsCrossed className="h-8 w-8 mb-3 opacity-30" />
          <p className="text-sm font-medium">No categories yet</p>
          <p className="text-xs">Create your first category to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((category, index) => {
            const categoryItems = getCategoryItems(category.id);
            const isExpanded = expandedCategories.has(category.id);

            return (
              <div
                key={category.id}
                className="bg-card border border-border rounded-lg animate-fade-slide-up"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <div className="flex items-center justify-between px-4 py-3">
                  <button
                    className="flex items-center gap-2.5 flex-1 text-left"
                    onClick={() => toggleCategory(category.id)}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                    <div>
                      <h3 className="font-semibold text-base text-foreground">
                        {category.name}
                      </h3>
                      {category.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {category.description}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded ml-2">
                      {categoryItems.length}
                    </span>
                  </button>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => { setSelectedCategoryId(category.id); setEditingItem(null); setItemFormOpen(true); }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => { setEditingCategory(category); setCategoryFormOpen(true); }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteCategory(category.id)}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 space-y-2 border-t border-border pt-3">
                    {categoryItems.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">
                        No items in this category
                      </p>
                    ) : (
                      categoryItems.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          onEdit={(item) => { setEditingItem(item); setItemFormOpen(true); }}
                          onDelete={handleDeleteItem}
                          onToggleAvailability={handleToggleAvailability}
                        />
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <CategoryForm
        open={categoryFormOpen}
        onOpenChange={setCategoryFormOpen}
        onSubmit={editingCategory ? handleUpdateCategory : handleCreateCategory}
        defaultValues={editingCategory ? { ...editingCategory, description: editingCategory.description ?? undefined } : undefined}
        title={editingCategory ? "Edit Category" : "New Category"}
      />

      <ItemForm
        open={itemFormOpen}
        onOpenChange={setItemFormOpen}
        onSubmit={editingItem ? handleUpdateItem : handleCreateItem}
        defaultValues={
          editingItem
            ? { ...editingItem, description: editingItem.description ?? undefined }
            : selectedCategoryId
            ? { category_id: selectedCategoryId }
            : undefined
        }
        categories={categories}
        title={editingItem ? "Edit Item" : "New Item"}
      />
    </div>
  );
}
