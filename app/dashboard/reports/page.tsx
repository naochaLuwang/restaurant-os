"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  BarChart3,
  TrendingUp,
  ShoppingCart,
  Receipt,
  Calendar,
  ArrowUpRight,
  IndianRupee,
  Sunset,
  Lock,
} from "lucide-react";

interface OrderRow {
  id: string;
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  discount_type: string | null;
  discount_value: number;
  payment_method: string | null;
  created_at: string;
  order_items?: { quantity: number; unit_price: number; menu_item_id: string; menu_items?: { name: string } | null }[];
}

const datePresets = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
] as const;

function getDateRange(preset: string): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);

  if (preset === "today") {
    end.setDate(end.getDate() + 1);
  } else if (preset === "yesterday") {
    start.setDate(start.getDate() - 1);
    end.setDate(end.getDate());
  } else if (preset === "week") {
    start.setDate(start.getDate() - start.getDay());
    end.setDate(end.getDate() + (6 - end.getDay()) + 1);
  } else if (preset === "month") {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1);
  }

  return { start, end };
}

export default function ReportsPage() {
  const supabase = createClient();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [datePreset, setDatePreset] = useState("today");
  const [currency, setCurrency] = useState("₹");
  const [closingDay, setClosingDay] = useState(false);

  const fetchData = useCallback(async () => {
    const range = getDateRange(datePreset);

    const [orderResult, settingsResult] = await Promise.all([
      supabase
        .from("orders")
        .select(`
          id, status, subtotal, tax, total, discount_type, discount_value, payment_method, created_at,
          order_items (quantity, unit_price, menu_item_id, menu_items (name))
        `)
        .in("status", ["served", "closed"])
        .gte("created_at", range.start.toISOString())
        .lt("created_at", range.end.toISOString())
        .order("created_at", { ascending: false }),
      supabase.from("restaurant_settings").select("currency").limit(1).maybeSingle(),
    ]);

    if (orderResult.data) {
      const normalized = orderResult.data.map((order: Record<string, unknown>) => ({
        ...order,
        order_items: Array.isArray(order.order_items)
          ? (order.order_items as Record<string, unknown>[]).map((item) => ({
              ...item,
              menu_items: Array.isArray(item.menu_items) ? item.menu_items[0] : item.menu_items,
            }))
          : [],
      })) as OrderRow[];
      setOrders(normalized);
    }

    if (settingsResult.data?.currency) setCurrency(settingsResult.data.currency);
    setLoading(false);
  }, [supabase, datePreset]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stats = useMemo(() => {
    const closedOrders = orders.filter((o) => o.status === "closed");
    const totalRevenue = closedOrders.reduce((sum, o) => sum + o.total, 0);
    const totalDiscount = closedOrders.reduce((sum, o) => {
      if (!o.discount_type) return sum;
      if (o.discount_type === "flat") return sum + o.discount_value;
      return sum + (o.subtotal * o.discount_value) / 100;
    }, 0);
    const avgOrderValue = closedOrders.length > 0 ? totalRevenue / closedOrders.length : 0;
    const totalGuests = closedOrders.length;

    // Payment breakdown
    const paymentBreakdown: Record<string, number> = {};
    for (const order of closedOrders) {
      const method = order.payment_method || "unpaid";
      paymentBreakdown[method] = (paymentBreakdown[method] || 0) + order.total;
    }

    // Top selling items
    const itemCounts: Record<string, { name: string; quantity: number; revenue: number }> = {};
    for (const order of closedOrders) {
      for (const item of order.order_items || []) {
        const key = item.menu_item_id;
        if (!itemCounts[key]) {
          itemCounts[key] = {
            name: (item.menu_items as unknown as { name: string })?.name || "Unknown",
            quantity: 0,
            revenue: 0,
          };
        }
        itemCounts[key].quantity += item.quantity;
        itemCounts[key].revenue += item.unit_price * item.quantity;
      }
    }

    const topItems = Object.values(itemCounts)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);

    // Hourly distribution
    const hourly: Record<number, number> = {};
    for (const order of closedOrders) {
      const hour = new Date(order.created_at).getHours();
      hourly[hour] = (hourly[hour] || 0) + 1;
    }

    return {
      totalRevenue,
      totalDiscount,
      avgOrderValue,
      totalGuests,
      closedCount: closedOrders.length,
      pendingCount: orders.length - closedOrders.length,
      paymentBreakdown,
      topItems,
      hourly,
    };
  }, [orders]);

  const peakHour = useMemo(() => {
    const entries = Object.entries(stats.hourly);
    if (entries.length === 0) return null;
    return entries.reduce((max, [hour, count]) =>
      count > max[1] ? [hour, count] : max
    );
  }, [stats.hourly]);

  async function handleCloseDay() {
    setClosingDay(true);

    const { error } = await supabase
      .from("orders")
      .update({ status: "closed" })
      .eq("status", "served")
      .gte("created_at", getDateRange("today").start.toISOString())
      .lt("created_at", getDateRange("today").end.toISOString());

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Day closed — all served orders marked as closed");
      fetchData();
    }
    setClosingDay(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          Loading report...
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-5 lg:p-6 xl:p-8 space-y-6">
      {/* Date selector */}
      <div className="flex items-center gap-2 animate-fade-slide-up">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        {datePresets.map((preset) => (
          <button
            key={preset.value}
            onClick={() => setDatePreset(preset.value)}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-full transition-all",
              datePreset === preset.value
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-slide-up" style={{ animationDelay: "60ms" }}>
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <IndianRupee className="h-3.5 w-3.5" />
            <span className="text-xs">Revenue</span>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {currency}{stats.totalRevenue.toFixed(0)}
          </p>
        </div>

        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShoppingCart className="h-3.5 w-3.5" />
            <span className="text-xs">Orders</span>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.closedCount}
          </p>
          {stats.pendingCount > 0 && (
            <p className="text-[10px] text-amber-600">{stats.pendingCount} pending</p>
          )}
        </div>

        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Receipt className="h-3.5 w-3.5" />
            <span className="text-xs">Avg Order</span>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {currency}{stats.avgOrderValue.toFixed(0)}
          </p>
        </div>

        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp className="h-3.5 w-3.5" />
            <span className="text-xs">Discounts</span>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {currency}{stats.totalDiscount.toFixed(0)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top selling items */}
        <div className="bg-card border border-border rounded-lg p-5 space-y-3 animate-fade-slide-up" style={{ animationDelay: "120ms" }}>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Top Selling Items</h3>
          </div>
          {stats.topItems.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No data</p>
          ) : (
            <div className="space-y-2">
              {stats.topItems.map((item, i) => {
                const maxQty = stats.topItems[0].quantity;
                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-foreground font-medium truncate flex-1 mr-2">
                        {i + 1}. {item.name}
                      </span>
                      <span className="text-muted-foreground tabular-nums shrink-0">
                        {item.quantity} sold · {currency}{item.revenue.toFixed(0)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${(item.quantity / maxQty) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payment breakdown + Peak hour */}
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-lg p-5 space-y-3 animate-fade-slide-up" style={{ animationDelay: "150ms" }}>
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Payment Methods</h3>
            </div>
            {Object.keys(stats.paymentBreakdown).length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No data</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(stats.paymentBreakdown).map(([method, amount]) => (
                  <div key={method} className="flex items-center justify-between text-xs">
                    <span className="text-foreground font-medium capitalize">{method}</span>
                    <span className="text-muted-foreground tabular-nums font-semibold">
                      {currency}{amount.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-card border border-border rounded-lg p-5 space-y-3 animate-fade-slide-up" style={{ animationDelay: "180ms" }}>
            <div className="flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Peak Hour</h3>
            </div>
            {peakHour ? (
              <div>
                <p className="text-3xl font-bold text-foreground tabular-nums">
                  {parseInt(peakHour[0]) % 12 || 12}:00 {parseInt(peakHour[0]) >= 12 ? "PM" : "AM"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {peakHour[1]} orders during this hour
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-4 text-center">No data</p>
            )}
          </div>
        </div>
      </div>

      {/* End of Day */}
      {datePreset === "today" && (
        <div className="bg-card border border-border rounded-lg p-5 animate-fade-slide-up" style={{ animationDelay: "200ms" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-100">
                <Sunset className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">End of Day</h3>
                <p className="text-xs text-muted-foreground">
                  Close all served orders for today and generate final summary
                </p>
              </div>
            </div>
            <Button
              onClick={handleCloseDay}
              disabled={closingDay || stats.pendingCount === 0}
              variant={stats.pendingCount > 0 ? "default" : "outline"}
            >
              {closingDay ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Closing...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Close Day ({stats.pendingCount} pending)
                </span>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
