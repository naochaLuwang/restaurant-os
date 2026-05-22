"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  ShoppingCart,
  Minus,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  Store,
  ShoppingBag,
  Bike,
  ArrowLeft,
  Check,
  User,
  Phone,
  MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  sort_order: number;
}

interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  food_type: string;
  available: boolean;
}

interface CartItem {
  id: string;
  menuItem: MenuItem;
  quantity: number;
}

type OrderMode = "dine-in" | "takeaway" | "delivery";
type PageStep = "mode" | "menu" | "cart" | "confirm";

export default function MenuPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    }>
      <MenuContent />
    </Suspense>
  );
}

function MenuContent() {
  const searchParams = useSearchParams();
  const tableId = searchParams.get("table");

  const supabase = createClient();

  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState({ name: "", currency: "₹", tax_rate: 0 });

  const [mode, setMode] = useState<OrderMode | null>(tableId ? "dine-in" : null);
  const [step, setStep] = useState<PageStep>(tableId ? "menu" : "mode");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Customer info
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  const [tableNumber, setTableNumber] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    const [catResult, itemResult, settingsResult] = await Promise.all([
      supabase.from("categories").select("*").eq("active", true).order("sort_order"),
      supabase
        .from("menu_items")
        .select("*")
        .eq("available", true)
        .order("sort_order"),
      supabase.from("restaurant_settings").select("name, currency, tax_rate").limit(1).maybeSingle(),
    ]);

    if (catResult.data) setCategories(catResult.data);
    if (itemResult.data) setMenuItems(itemResult.data as MenuItem[]);
    if (settingsResult.data) setSettings(settingsResult.data as typeof settings);

    // Get table number if table_id is present
    if (tableId) {
      const { data: table } = await supabase
        .from("tables")
        .select("table_number")
        .eq("id", tableId)
        .single();
      if (table) setTableNumber(table.table_number);
    }
  }, [supabase, tableId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredItems =
    selectedCategoryId === "all"
      ? menuItems
      : menuItems.filter((item) => item.category_id === selectedCategoryId);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce((s, i) => s + i.menuItem.price * i.quantity, 0);
  const tax = subtotal * (settings.tax_rate / 100);
  const total = subtotal + tax;

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((ci) => ci.menuItem.id === item.id);
      if (existing) {
        return prev.map((ci) =>
          ci.id === existing.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        );
      }
      return [...prev, { id: crypto.randomUUID(), menuItem: item, quantity: 1 }];
    });
  }

  function updateQty(cartItemId: string, delta: number) {
    setCart((prev) => {
      const item = prev.find((ci) => ci.id === cartItemId);
      if (!item) return prev;
      if (item.quantity + delta <= 0) return prev.filter((ci) => ci.id !== cartItemId);
      return prev.map((ci) =>
        ci.id === cartItemId ? { ...ci, quantity: ci.quantity + delta } : ci
      );
    });
  }

  function removeItem(cartItemId: string) {
    setCart((prev) => prev.filter((ci) => ci.id !== cartItemId));
  }

  async function placeOrder() {
    if (cart.length === 0) return;

    if (mode === "delivery" && !deliveryAddress.trim()) {
      toast.error("Please enter delivery address");
      return;
    }

    setSubmitting(true);

    try {
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          table_id: mode === "dine-in" ? tableId : null,
          order_type: mode,
          status: "new",
          subtotal: Math.round(subtotal * 100) / 100,
          tax: Math.round(tax * 100) / 100,
          total: Math.round(total * 100) / 100,
          customer_name: customerName || null,
          customer_phone: customerPhone || null,
          delivery_address: mode === "delivery" ? deliveryAddress : null,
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

      setStep("confirm");
      setCart([]);
    } catch {
      toast.error("Failed to place order");
    } finally {
      setSubmitting(false);
    }
  }

  // Mode selection screen
  if (step === "mode") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <div className="text-center pt-12 pb-8 px-4">
          <h1 className="text-2xl font-bold text-foreground">{settings.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">How would you like to order?</p>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6 gap-4 max-w-sm mx-auto w-full">
          <button
            onClick={() => { setMode("dine-in"); setStep("menu"); }}
            className="w-full flex items-center gap-4 p-5 bg-card border border-border rounded-xl hover:border-primary/50 transition-all active:scale-[0.98]"
          >
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-emerald-100">
              <Store className="h-6 w-6 text-emerald-600" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Dine-in</p>
              <p className="text-xs text-muted-foreground">Order from your table</p>
            </div>
          </button>

          <button
            onClick={() => { setMode("takeaway"); setStep("menu"); }}
            className="w-full flex items-center gap-4 p-5 bg-card border border-border rounded-xl hover:border-primary/50 transition-all active:scale-[0.98]"
          >
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-amber-100">
              <ShoppingBag className="h-6 w-6 text-amber-600" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Takeaway</p>
              <p className="text-xs text-muted-foreground">Pick up when ready</p>
            </div>
          </button>

          <button
            onClick={() => { setMode("delivery"); setStep("menu"); }}
            className="w-full flex items-center gap-4 p-5 bg-card border border-border rounded-xl hover:border-primary/50 transition-all active:scale-[0.98]"
          >
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-blue-100">
              <Bike className="h-6 w-6 text-blue-600" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Delivery</p>
              <p className="text-xs text-muted-foreground">Delivered to your door</p>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // Confirmation screen
  if (step === "confirm") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 mb-4">
          <Check className="h-8 w-8 text-emerald-600" />
        </div>
        <h1 className="text-xl font-bold text-foreground mb-2">Order Placed!</h1>
        <p className="text-sm text-muted-foreground text-center mb-6">
          {mode === "dine-in"
            ? `Your order has been sent to the kitchen. We'll serve it at your table shortly.`
            : mode === "takeaway"
              ? `We'll prepare your order. You'll be notified when it's ready for pickup.`
              : `Your order is being prepared and will be delivered to your address.`}
        </p>
        <Button
          onClick={() => {
            setStep("menu");
            setSelectedCategoryId("all");
          }}
        >
          Order More
        </Button>
      </div>
    );
  }

  // Menu screen
  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-base font-semibold text-foreground">{settings.name}</h1>
            {mode === "dine-in" && tableNumber && (
              <p className="text-[11px] text-muted-foreground">Table {tableNumber}</p>
            )}
            {mode === "takeaway" && (
              <p className="text-[11px] text-amber-600">Takeaway</p>
            )}
            {mode === "delivery" && (
              <p className="text-[11px] text-blue-600">Delivery</p>
            )}
          </div>
          <button
            onClick={() => setCartOpen(true)}
            className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-muted"
          >
            <ShoppingCart className="h-5 w-5 text-foreground" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-none">
          <button
            onClick={() => setSelectedCategoryId("all")}
            className={cn(
              "shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
              selectedCategoryId === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            )}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(cat.id)}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                selectedCategoryId === cat.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu items */}
      <div className="grid grid-cols-2 gap-3 p-4">
        {filteredItems.map((item) => {
          const inCart = cart.find((ci) => ci.menuItem.id === item.id);
          return (
            <div
              key={item.id}
              className="bg-card border border-border rounded-xl overflow-hidden"
            >
              {item.image_url ? (
                <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                  <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="aspect-[4/3] w-full flex items-center justify-center bg-muted/50">
                  <span className="text-2xl opacity-20">🍽</span>
                </div>
              )}
              <div className="p-3">
                <p className="text-sm font-medium text-foreground line-clamp-1">{item.name}</p>
                {item.description && (
                  <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{item.description}</p>
                )}
                <div className="flex items-center justify-between mt-2">
                  <span className="text-sm font-bold text-primary tabular-nums">
                    {settings.currency}{item.price.toFixed(0)}
                  </span>
                  {inCart ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQty(inCart.id, -1)}
                        className="flex items-center justify-center w-7 h-7 rounded-md bg-muted"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold tabular-nums">
                        {inCart.quantity}
                      </span>
                      <button
                        onClick={() => updateQty(inCart.id, 1)}
                        className="flex items-center justify-center w-7 h-7 rounded-md bg-primary text-primary-foreground"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(item)}
                      className="flex items-center justify-center w-7 h-7 rounded-md bg-primary text-primary-foreground"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Cart sheet */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex flex-col">
          <div className="absolute inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-background rounded-t-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="text-base font-semibold text-foreground">Your Order</h2>
              <button onClick={() => setCartOpen(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            {/* Customer info for takeaway/delivery */}
            {(mode === "takeaway" || mode === "delivery") && (
              <div className="px-5 py-3 border-b border-border space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your name"
                      className="w-full h-9 pl-8 pr-2 text-sm bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                  <div className="relative w-36">
                    <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone"
                      className="w-full h-9 pl-8 pr-2 text-sm bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </div>
                {mode === "delivery" && (
                  <div className="relative">
                    <MapPin className="absolute left-2.5 top-3 h-3.5 w-3.5 text-muted-foreground" />
                    <textarea
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Delivery address *"
                      rows={2}
                      className="w-full pl-8 pr-2 py-2 text-sm bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Cart items */}
            <div className="flex-1 overflow-y-auto px-5 py-3">
              {cart.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Your cart is empty</p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.menuItem.name}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {settings.currency}{item.menuItem.price.toFixed(0)} each
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQty(item.id, -1)}
                          className="flex items-center justify-center w-7 h-7 rounded-md bg-muted"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() => updateQty(item.id, 1)}
                          className="flex items-center justify-center w-7 h-7 rounded-md bg-muted"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold tabular-nums w-14 text-right">
                        {settings.currency}{(item.menuItem.price * item.quantity).toFixed(0)}
                      </span>
                      <button onClick={() => removeItem(item.id)}>
                        <X className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Summary */}
            {cart.length > 0 && (
              <div className="border-t border-border px-5 py-4 space-y-2">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{settings.currency}{subtotal.toFixed(0)}</span>
                </div>
                {settings.tax_rate > 0 && (
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Tax ({settings.tax_rate}%)</span>
                    <span className="tabular-nums">{settings.currency}{tax.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-foreground pt-2 border-t border-border/50">
                  <span>Total</span>
                  <span className="tabular-nums">{settings.currency}{total.toFixed(0)}</span>
                </div>
                <Button
                  onClick={placeOrder}
                  disabled={submitting}
                  className="w-full h-12 text-base font-semibold mt-2"
                >
                  {submitting ? "Placing Order..." : `Place Order — ${settings.currency}${total.toFixed(0)}`}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating cart bar */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-background via-background to-transparent">
          <Button
            onClick={() => setCartOpen(true)}
            className="w-full h-12 text-base font-semibold rounded-xl shadow-lg"
          >
            <ShoppingCart className="h-5 w-5 mr-2" />
            View Cart · {cartCount} items · {settings.currency}{total.toFixed(0)}
          </Button>
        </div>
      )}
    </div>
  );
}
