"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { createClient } from "@/utils/supabase/client";
import { PosMenuGrid } from "@/components/pos/pos-menu-grid";
import { PosCart } from "@/components/pos/pos-cart";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShoppingCart, Search, X, Keyboard, ChevronDown, ChevronUp, EyeOff, Store, Bike, ShoppingBag } from "lucide-react";
import { PosUpsell } from "@/components/pos/pos-upsell";
import { cn } from "@/lib/utils";
import type { Category, MenuItem, Table, CartItem } from "@/types/pos";

export type OrderType = "walk-in" | "takeaway" | "delivery";

const orderTypes = [
  { id: "walk-in" as OrderType, label: "Walk-in", icon: Store, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  { id: "takeaway" as OrderType, label: "Takeaway", icon: ShoppingBag, color: "text-amber-600 bg-amber-50 border-amber-200" },
  { id: "delivery" as OrderType, label: "Delivery", icon: Bike, color: "text-blue-600 bg-blue-50 border-blue-200" },
];

export default function PosPage() {
  const supabase = createClient();
  const searchRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [settings, setSettings] = useState({ tax_rate: 0, currency: "₹" });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("walk-in");
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [openOrderCount, setOpenOrderCount] = useState(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [submitting, setSubmitting] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [manageMode, setManageMode] = useState(false);

  // Customer info for takeaway/delivery
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  const fetchData = useCallback(async () => {
    const [catResult, itemResult, tableResult, settingsResult] = await Promise.all([
      supabase.from("categories").select("*").eq("active", true).order("sort_order"),
      supabase
        .from("menu_items")
        .select("*, modifier_groups(*, modifiers(*))")
        .eq("available", true)
        .order("sort_order"),
      supabase.from("tables").select("*").eq("active", true).order("table_number"),
      supabase.from("restaurant_settings").select("tax_rate, currency").limit(1).maybeSingle(),
    ]);

    if (catResult.data) setCategories(catResult.data);

    if (itemResult.data) {
      const normalized = itemResult.data.map((item: Record<string, unknown>) => {
        let groups: Record<string, unknown>[] = [];
        if (Array.isArray(item.modifier_groups)) {
          groups = item.modifier_groups;
        } else if (item.modifier_groups && typeof item.modifier_groups === "object") {
          groups = [item.modifier_groups as Record<string, unknown>];
        }
        return {
          ...item,
          modifier_groups: groups.map((g) => ({
            ...g,
            modifiers: Array.isArray(g.modifiers) ? g.modifiers : [],
          })),
        };
      }) as MenuItem[];
      setMenuItems(normalized);
    }

    if (tableResult.data) setTables(tableResult.data);
    if (settingsResult.data) {
      setSettings({
        tax_rate: settingsResult.data.tax_rate,
        currency: settingsResult.data.currency || "₹",
      });
    }
  }, [supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Check how many open orders the selected table has
  useEffect(() => {
    if (!selectedTableId) {
      setOpenOrderCount(0);
      return;
    }

    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("table_id", selectedTableId)
      .in("status", ["new", "preparing", "served"])
      .then(({ count }) => {
        setOpenOrderCount(count || 0);
      });
  }, [selectedTableId, supabase]);

  // Clear cart when table changes
  useEffect(() => {
    setCart([]);
  }, [selectedTableId]);

  // Filtered items based on search and category
  const filteredItems = useMemo(() => {
    let items = menuItems;

    if (selectedCategoryId !== "all") {
      items = items.filter((item) => item.category_id === selectedCategoryId);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.description && item.description.toLowerCase().includes(q))
      );
    }

    return items;
  }, [menuItems, selectedCategoryId, search]);

  // Reset highlight when filtered items change
  useEffect(() => {
    setHighlightIndex(-1);
  }, [filteredItems.length, search, selectedCategoryId]);

  // Global keyboard handler
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isInput)) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }

      if (e.key === "Escape") {
        if (search) {
          setSearch("");
          searchRef.current?.blur();
        } else {
          searchRef.current?.blur();
          setHighlightIndex(-1);
        }
        return;
      }

      if (!isInput) {
        const cols = getGridCols();

        if (e.key === "ArrowRight") {
          e.preventDefault();
          setHighlightIndex((prev) =>
            prev < filteredItems.length - 1 ? prev + 1 : 0
          );
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setHighlightIndex((prev) =>
            prev > 0 ? prev - 1 : filteredItems.length - 1
          );
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setHighlightIndex((prev) =>
            prev + cols < filteredItems.length ? prev + cols : prev
          );
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setHighlightIndex((prev) => (prev - cols >= 0 ? prev - cols : prev));
        } else if (e.key === "Enter" && highlightIndex >= 0) {
          e.preventDefault();
          const item = filteredItems[highlightIndex];
          if (item) addToCart(item);
        }

        if (e.key >= "1" && e.key <= "9") {
          const idx = parseInt(e.key) - 1;
          if (idx === 0) {
            setSelectedCategoryId("all");
          } else if (categories[idx - 1]) {
            setSelectedCategoryId(categories[idx - 1].id);
          }
        }
        if (e.key === "0") {
          setSelectedCategoryId("all");
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [search, filteredItems, highlightIndex, categories, selectedCategoryId]);

  function getGridCols() {
    if (typeof window === "undefined") return 3;
    const w = window.innerWidth;
    if (w >= 1280) return 6;
    if (w >= 1024) return 5;
    if (w >= 768) return 5;
    if (w >= 640) return 4;
    return 3;
  }

  async function toggleAvailability(item: MenuItem) {
    const newState = !item.available;
    const { error } = await supabase
      .from("menu_items")
      .update({ available: newState })
      .eq("id", item.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    setMenuItems((prev) =>
      prev.map((mi) => (mi.id === item.id ? { ...mi, available: newState } : mi))
    );
    toast.success(`${item.name} ${newState ? "available" : "sold out"}`);
  }

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((ci) => ci.menuItem.id === item.id);
      if (existing) {
        return prev.map((ci) =>
          ci.id === existing.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        );
      }
      return [
        ...prev,
        { id: crypto.randomUUID(), menuItem: item, quantity: 1, modifiers: [], notes: "" },
      ];
    });
    toast.success(`${item.name} added`);
  }

  function updateCartQuantity(cartItemId: string, delta: number) {
    setCart((prev) => {
      const item = prev.find((ci) => ci.id === cartItemId);
      if (!item) return prev;
      if (item.quantity + delta <= 0) return prev.filter((ci) => ci.id !== cartItemId);
      return prev.map((ci) =>
        ci.id === cartItemId ? { ...ci, quantity: ci.quantity + delta } : ci
      );
    });
  }

  function removeCartItem(cartItemId: string) {
    setCart((prev) => prev.filter((ci) => ci.id !== cartItemId));
  }

  function clearCart() {
    setCart([]);
    setSelectedTableId(null);
    setCustomerName("");
    setCustomerPhone("");
    setDeliveryAddress("");
  }

  async function submitOrder(discount: { type: "flat" | "percent"; value: number } | null) {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    // Validation based on order type
    if (orderType === "walk-in" && !selectedTableId) {
      toast.error("Select a table first");
      return;
    }

    if (orderType === "delivery" && !deliveryAddress.trim()) {
      toast.error("Enter delivery address");
      return;
    }

    setSubmitting(true);

    try {
      const subtotal = cart.reduce(
        (sum, item) => sum + item.menuItem.price * item.quantity,
        0
      );

      // Calculate discount
      let discountAmount = 0;
      if (discount && discount.value > 0) {
        if (discount.type === "flat") {
          discountAmount = Math.min(discount.value, subtotal);
        } else {
          discountAmount = (subtotal * Math.min(discount.value, 100)) / 100;
        }
      }

      const afterDiscount = subtotal - discountAmount;
      const tax = afterDiscount * (settings.tax_rate / 100);
      const total = afterDiscount + tax;

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          table_id: orderType === "walk-in" ? selectedTableId : null,
          order_type: orderType,
          status: "new",
          subtotal: Math.round(subtotal * 100) / 100,
          tax: Math.round(tax * 100) / 100,
          total: Math.round(total * 100) / 100,
          discount_type: discount?.type || null,
          discount_value: discount?.value || 0,
          customer_name: customerName || null,
          customer_phone: customerPhone || null,
          delivery_address: orderType === "delivery" ? deliveryAddress : null,
          notes: null,
        })
        .select("id")
        .single();

      if (orderError) {
        toast.error(orderError.message);
        return;
      }

      const orderItems = cart.map((item) => ({
        order_id: order.id,
        menu_item_id: item.menuItem.id,
        quantity: item.quantity,
        unit_price: item.menuItem.price,
        modifiers_json: [],
        notes: null,
      }));

      const { error: itemsError } = await supabase.from("order_items").insert(orderItems);

      if (itemsError) {
        toast.error(itemsError.message);
        return;
      }

      const typeLabel = orderType === "walk-in"
        ? `Table ${tables.find(t => t.id === selectedTableId)?.table_number || ""}`
        : orderType === "takeaway"
          ? "Takeaway"
          : `Delivery to ${customerName || "Customer"}`;

      toast.success(`Order placed — ${typeLabel}`);
      clearCart();
      setMobileCartOpen(false);
    } catch {
      toast.error("Failed to place order");
    } finally {
      setSubmitting(false);
    }
  }

  const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0);

  const cartProps = {
    cart,
    orderType,
    selectedTableId,
    tables,
    settings,
    submitting,
    openOrderCount,
    menuItems,
    customerName,
    customerPhone,
    deliveryAddress,
    onAddItem: addToCart,
    onOrderTypeChange: setOrderType,
    onTableChange: setSelectedTableId,
    onUpdateQuantity: updateCartQuantity,
    onRemoveItem: removeCartItem,
    onSubmit: submitOrder,
    onClear: clearCart,
    onCustomerNameChange: setCustomerName,
    onCustomerPhoneChange: setCustomerPhone,
    onDeliveryAddressChange: setDeliveryAddress,
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Left: Menu area */}
      <div className="flex-1 flex flex-col min-w-0 p-3 lg:p-4 overflow-hidden">
        {/* Search bar + manage toggle */}
        <div className="flex gap-2 mb-3 shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items... ( / )"
              className="w-full h-9 pl-9 pr-9 text-sm bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 placeholder:text-muted-foreground/60"
            />
            {search && (
              <button
                onClick={() => { setSearch(""); searchRef.current?.focus(); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <kbd className="hidden sm:inline-flex absolute right-9 top-1/2 -translate-y-1/2 h-5 px-1.5 text-[10px] font-medium text-muted-foreground bg-background border border-border rounded items-center">
              /
            </kbd>
          </div>
          <button
            onClick={() => setManageMode(!manageMode)}
            className={cn(
              "flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-medium transition-all shrink-0",
              manageMode
                ? "bg-red-100 text-red-700 border border-red-200"
                : "bg-muted text-muted-foreground hover:text-foreground border border-transparent"
            )}
          >
            <EyeOff className="h-3.5 w-3.5" />
            {manageMode ? "Done" : "Sold Out"}
          </button>
        </div>

        {/* Keyboard shortcuts guide */}
        <button
          onClick={() => setShowShortcuts(!showShortcuts)}
          className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors shrink-0 mb-1"
        >
          <Keyboard className="h-3.5 w-3.5" />
          <span>Keyboard shortcuts</span>
          {showShortcuts ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {showShortcuts && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 p-3 bg-muted/40 rounded-lg mb-2 shrink-0 animate-fade-slide-up">
            <div className="flex items-center gap-2">
              <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-medium bg-background border border-border rounded">/</kbd>
              <span className="text-[11px] text-muted-foreground">Search items</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-medium bg-background border border-border rounded">Esc</kbd>
              <span className="text-[11px] text-muted-foreground">Clear search</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-medium bg-background border border-border rounded">←→↑↓</kbd>
              <span className="text-[11px] text-muted-foreground">Navigate items</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-medium bg-background border border-border rounded">Enter</kbd>
              <span className="text-[11px] text-muted-foreground">Add to cart</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-medium bg-background border border-border rounded">1-9</kbd>
              <span className="text-[11px] text-muted-foreground">Select category</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-medium bg-background border border-border rounded">0</kbd>
              <span className="text-[11px] text-muted-foreground">Show all</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 text-[10px] font-medium bg-background border border-border rounded">Ctrl+K</kbd>
              <span className="text-[11px] text-muted-foreground">Focus search</span>
            </div>
          </div>
        )}

        <PosMenuGrid
          categories={categories}
          menuItems={filteredItems}
          selectedCategoryId={selectedCategoryId}
          onCategoryChange={setSelectedCategoryId}
          onItemSelect={addToCart}
          onToggleAvailability={toggleAvailability}
          currency={settings.currency}
          highlightIndex={highlightIndex}
          searchActive={!!search.trim()}
          showManageMode={manageMode}
        />
      </div>

      {/* Right: Cart panel (desktop) */}
      <div className="hidden lg:flex lg:w-[340px] lg:shrink-0 lg:border-l lg:border-border lg:flex-col bg-card">
        <PosCart {...cartProps} />
      </div>

      {/* Mobile: Floating cart button */}
      {cartItemCount > 0 && (
        <div className="lg:hidden fixed bottom-5 right-5 z-40">
          <Button
            onClick={() => setMobileCartOpen(true)}
            className="h-14 w-14 rounded-full shadow-lg relative"
            size="icon"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
              {cartItemCount}
            </span>
          </Button>
        </div>
      )}

      {/* Mobile: Cart sheet */}
      <Sheet open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col p-0">
          <SheetTitle className="sr-only">Current Order</SheetTitle>
          <PosCart {...cartProps} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
