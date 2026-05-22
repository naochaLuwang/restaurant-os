"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/utils/supabase/client";
import { KitchenOrderCard } from "@/components/kitchen/kitchen-order-card";
import { OrderListener } from "@/components/orders/order-listener";
import { toast } from "sonner";
import { ChefHat, Flame, Clock, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  modifiers_json: { name: string; price: number }[];
  notes: string | null;
  menu_items?: { name: string; prep_time?: number } | null;
}

interface KitchenOrder {
  id: string;
  status: "new" | "preparing";
  subtotal: number;
  tax: number;
  total: number;
  created_at: string;
  notes: string | null;
  tables?: { table_number: string; zone: string | null } | null;
  order_items?: OrderItem[];
  estimated_prep_time?: number;
  estimated_ready_at?: Date;
}

function calcPrepTime(order: KitchenOrder): number {
  if (!order.order_items || order.order_items.length === 0) return 15;

  // Total prep time = max(item.prep_time) + sum of other items * 0.3 (parallel prep)
  const prepTimes = order.order_items.map((item) => {
    const itemPrep = item.menu_items?.prep_time || 15;
    return itemPrep * Math.min(item.quantity, 2); // diminishing returns for qty
  });

  const maxPrep = Math.max(...prepTimes);
  const otherPrep = prepTimes
    .sort((a, b) => b - a)
    .slice(1)
    .reduce((sum, t) => sum + t * 0.3, 0);

  return Math.ceil(maxPrep + otherPrep);
}

function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function KitchenPage() {
  const supabase = createClient();
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortByPrep, setSortByPrep] = useState(true);

  const fetchOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        id, status, subtotal, tax, total, created_at, notes,
        tables (table_number, zone),
        order_items (id, quantity, unit_price, modifiers_json, notes, menu_items (name, prep_time))
      `)
      .in("status", ["new", "preparing"])
      .order("created_at", { ascending: true });

    if (error) {
      toast.error(error.message);
    } else if (data) {
      const normalized = (data as unknown[]).map((order: unknown) => {
        const o = order as Record<string, unknown>;
        return {
          ...o,
          tables: Array.isArray(o.tables) ? o.tables[0] : o.tables,
          order_items: Array.isArray(o.order_items)
            ? (o.order_items as unknown[]).map((item: unknown) => {
                const i = item as Record<string, unknown>;
                return { ...i, menu_items: Array.isArray(i.menu_items) ? i.menu_items[0] : i.menu_items };
              })
            : o.order_items,
        };
      }) as KitchenOrder[];

      // Calculate prep times and ready estimates
      for (const order of normalized) {
        order.estimated_prep_time = calcPrepTime(order);

        const elapsed = Math.floor(
          (Date.now() - new Date(order.created_at).getTime()) / 60000
        );
        const remaining = Math.max(0, order.estimated_prep_time - elapsed);
        order.estimated_ready_at = new Date(Date.now() + remaining * 60000);
      }

      setOrders(normalized);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  async function handleAdvance(orderId: string, newStatus: string) {
    const { error } = await supabase.from("orders").update({ status: newStatus }).eq("id", orderId);
    if (error) { toast.error(error.message); return; }
    toast.success(newStatus === "preparing" ? "Now preparing" : "Order served");
    fetchOrders();
  }

  // Sort: quick items first if sortByPrep is enabled
  let newOrders = orders.filter((o) => o.status === "new");
  let preparingOrders = orders.filter((o) => o.status === "preparing");

  if (sortByPrep) {
    newOrders = [...newOrders].sort(
      (a, b) => (a.estimated_prep_time || 15) - (b.estimated_prep_time || 15)
    );
    preparingOrders = [...preparingOrders].sort(
      (a, b) => (a.estimated_prep_time || 15) - (b.estimated_prep_time || 15)
    );
  }

  const totalPendingTime = newOrders.reduce(
    (sum, o) => sum + (o.estimated_prep_time || 15),
    0
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          Loading kitchen display...
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-5 lg:p-6 xl:p-8 space-y-5">
      <OrderListener onNewOrder={fetchOrders} />

      {/* Header */}
      <div className="flex items-center justify-between animate-fade-slide-up">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Flame className="h-4 w-4 text-primary kitchen-pulse" />
            <span>Live</span>
          </div>
          {newOrders.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>
                Pending: <strong className="text-foreground">{formatMinutes(totalPendingTime)}</strong>
              </span>
            </div>
          )}
        </div>
        <button
          onClick={() => setSortByPrep(!sortByPrep)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
            sortByPrep
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground hover:text-foreground"
          )}
        >
          <Zap className="h-3 w-3" />
          Smart Queue {sortByPrep ? "ON" : "OFF"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* New Orders */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-primary kitchen-pulse" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-primary">
              New Orders
            </h2>
            <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
              {newOrders.length}
            </span>
          </div>
          {newOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 rounded-lg border border-dashed border-border text-muted-foreground">
              <ChefHat className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">No new orders</p>
            </div>
          ) : (
            <div className="space-y-3">
              {newOrders.map((order, index) => (
                <div key={order.id} className="animate-fade-slide-up" style={{ animationDelay: `${index * 80}ms` }}>
                  <KitchenOrderCard order={order} onAdvance={handleAdvance} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Preparing */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Preparing
            </h2>
            <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
              {preparingOrders.length}
            </span>
          </div>
          {preparingOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 rounded-lg border border-dashed border-border text-muted-foreground">
              <p className="text-sm">No orders being prepared</p>
            </div>
          ) : (
            <div className="space-y-3">
              {preparingOrders.map((order, index) => (
                <div key={order.id} className="animate-fade-slide-up" style={{ animationDelay: `${index * 80}ms` }}>
                  <KitchenOrderCard order={order} onAdvance={handleAdvance} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
