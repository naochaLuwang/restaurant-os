"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/utils/supabase/client";
import { OrderCard } from "@/components/orders/order-card";
import { OrderListener } from "@/components/orders/order-listener";
import { PrintTableBill } from "@/components/orders/print-table-bill";
import { PaymentDialog } from "@/components/orders/payment-dialog";
import { SplitBillDialog } from "@/components/orders/split-bill-dialog";
import { TransferDialog } from "@/components/orders/transfer-dialog";
import { toast } from "sonner";
import { ClipboardList, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface OrderItem {
  id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  modifiers_json: { name: string; price: number }[];
  notes: string | null;
  menu_items?: { name: string } | null;
}

interface Order {
  id: string;
  table_id: string;
  status: "new" | "preparing" | "served" | "closed" | "cancelled";
  subtotal: number;
  tax: number;
  total: number;
  discount_type: string | null;
  discount_value: number;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  tables?: { table_number: string; zone: string | null } | null;
  order_items?: OrderItem[];
}

type OrderTab = "active" | "served" | "history";

const tabs: { key: OrderTab; label: string }[] = [
  { key: "active", label: "Active" },
  { key: "served", label: "Served" },
  { key: "history", label: "History" },
];

const datePresets = [
  { label: "All", value: "" },
  { label: "Today", value: "today" },
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
] as const;

function getDateRange(preset: string): { start: Date; end: Date } | null {
  if (!preset) return null;
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);

  if (preset === "today") {
    end.setDate(end.getDate() + 1);
  } else if (preset === "week") {
    start.setDate(start.getDate() - start.getDay());
    end.setDate(end.getDate() + (6 - end.getDay()) + 1);
  } else if (preset === "month") {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1);
  }

  return { start, end };
}

// Group orders by table
function groupByTable(orders: Order[]) {
  const groups = new Map<string, { table: { id: string; number: string; zone: string | null }; orders: Order[] }>();
  for (const order of orders) {
    const key = order.table_id;
    if (!groups.has(key)) {
      groups.set(key, {
        table: {
          id: order.table_id,
          number: order.tables?.table_number || "?",
          zone: order.tables?.zone || null,
        },
        orders: [],
      });
    }
    groups.get(key)!.orders.push(order);
  }
  return Array.from(groups.values());
}

export default function OrdersPage() {
  const supabase = createClient();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<OrderTab>("active");
  const [datePreset, setDatePreset] = useState<string>("today");
  const [customDate, setCustomDate] = useState<string>("");
  const [currency, setCurrency] = useState("₹");
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [splitOrder, setSplitOrder] = useState<Order | null>(null);
  const [transferOrder, setTransferOrder] = useState<Order | null>(null);
  const [tables, setTables] = useState<{ id: string; table_number: string; zone: string | null }[]>([]);

  const fetchOrders = useCallback(async () => {
    const [{ data, error }, settingsResult, tablesResult] = await Promise.all([
      supabase
        .from("orders")
        .select(`
          *,
          tables (table_number, zone),
          order_items (
            id,
            menu_item_id,
            quantity,
            unit_price,
            modifiers_json,
            notes,
            menu_items (name)
          )
        `)
        .order("created_at", { ascending: false }),
      supabase.from("restaurant_settings").select("currency").limit(1).maybeSingle(),
      supabase.from("tables").select("id, table_number, zone").eq("active", true).order("table_number"),
    ]);

    if (settingsResult.data?.currency) setCurrency(settingsResult.data.currency);
    if (tablesResult.data) setTables(tablesResult.data);

    if (error) {
      toast.error(error.message);
    } else if (data) {
      const normalized = data.map((order: any) => ({
        ...order,
        tables: Array.isArray(order.tables) ? order.tables[0] : order.tables,
        order_items: Array.isArray(order.order_items)
          ? order.order_items.map((item: any) => ({
              ...item,
              menu_items: Array.isArray(item.menu_items)
                ? item.menu_items[0]
                : item.menu_items,
            }))
          : order.order_items,
      }));
      setOrders(normalized);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function handleStatusChange(orderId: string, newStatus: string) {
    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Order ${newStatus}`);
    fetchOrders();
  }

  async function handlePayment(method: string, paidAmount: number) {
    if (!paymentOrder) return;

    const { error } = await supabase
      .from("orders")
      .update({
        status: "closed",
        payment_method: method,
        paid_amount: paidAmount,
      })
      .eq("id", paymentOrder.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Payment collected via ${method}`);
    setPaymentOrder(null);
    fetchOrders();
  }

  async function handleSplit(splitCount: number) {
    if (!splitOrder) return;

    // Create split orders
    const perPerson = splitOrder.total / splitCount;
    const perSubtotal = splitOrder.subtotal / splitCount;
    const perTax = splitOrder.tax / splitCount;

    for (let i = 0; i < splitCount; i++) {
      const { error } = await supabase.from("orders").insert({
        table_id: splitOrder.table_id,
        status: "served",
        subtotal: Math.round(perSubtotal * 100) / 100,
        tax: Math.round(perTax * 100) / 100,
        total: Math.round(perPerson * 100) / 100,
        notes: `Split ${i + 1} of ${splitCount} from order #${splitOrder.id.slice(-6).toUpperCase()}`,
      });

      if (error) {
        toast.error(error.message);
        return;
      }
    }

    // Close the original order
    await supabase
      .from("orders")
      .update({ status: "closed" })
      .eq("id", splitOrder.id);

    toast.success(`Bill split into ${splitCount}`);
    setSplitOrder(null);
    fetchOrders();
  }

  async function handleTransfer(newTableId: string) {
    if (!transferOrder) return;

    const { error } = await supabase
      .from("orders")
      .update({ table_id: newTableId })
      .eq("id", transferOrder.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    const newTable = tables.find((t) => t.id === newTableId);
    toast.success(`Order transferred to Table ${newTable?.table_number || "?"}`);
    setTransferOrder(null);
    fetchOrders();
  }

  async function handleCloseTable(tableId: string, tableNumber: string) {
    const { error } = await supabase
      .from("orders")
      .update({ status: "closed" })
      .eq("table_id", tableId)
      .eq("status", "served");

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Table ${tableNumber} closed`);
    fetchOrders();
  }

  function filterByDate(order: Order): boolean {
    if (customDate) {
      const orderDate = new Date(order.created_at).toISOString().slice(0, 10);
      return orderDate === customDate;
    }
    const range = getDateRange(datePreset);
    if (!range) return true;
    const createdAt = new Date(order.created_at);
    return createdAt >= range.start && createdAt < range.end;
  }

  const activeOrders = orders.filter(
    (o) => filterByDate(o) && (o.status === "new" || o.status === "preparing")
  );
  const servedOrders = orders.filter(
    (o) => filterByDate(o) && o.status === "served"
  );
  const closedOrders = orders.filter(
    (o) => filterByDate(o) && (o.status === "closed" || o.status === "cancelled")
  );

  const servedByTable = groupByTable(servedOrders);

  const currentList =
    activeTab === "active"
      ? activeOrders
      : activeTab === "served"
        ? servedOrders
        : closedOrders;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          Loading orders...
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-5 lg:p-6 xl:p-8 space-y-6">
      <OrderListener onNewOrder={fetchOrders} />

      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-1 bg-muted p-1 rounded-full">
          {tabs.map((tab) => {
            const count =
              tab.key === "active"
                ? activeOrders.length
                : tab.key === "served"
                  ? servedOrders.length
                  : closedOrders.length;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "relative flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full transition-all",
                  activeTab === tab.key
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
                {count > 0 && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 text-[10px] font-semibold rounded-full",
                      activeTab === tab.key
                        ? "bg-primary/10 text-primary"
                        : "bg-muted-foreground/10 text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {datePresets.map((preset) => (
            <button
              key={preset.value}
              onClick={() => {
                setDatePreset(preset.value);
                setCustomDate("");
              }}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-full transition-all",
                !customDate && datePreset === preset.value
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {preset.label}
            </button>
          ))}
          <div className="relative">
            <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="date"
              value={customDate}
              onChange={(e) => {
                setCustomDate(e.target.value);
                setDatePreset("");
              }}
              className="h-7 w-32 rounded-full border border-border/60 bg-transparent pl-7 pr-2 text-xs text-foreground outline-none focus:border-primary/50"
            />
          </div>
        </div>
      </div>

      {/* Served tab: grouped by table */}
      {activeTab === "served" && servedByTable.length > 0 ? (
        <div className="space-y-6">
          {servedByTable.map((group) => {
            const tableTotal = group.orders.reduce((sum, o) => sum + o.total, 0);
            return (
              <div key={group.table.id} className="space-y-3">
                {/* Table header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      Table {group.table.number}
                    </span>
                    {group.table.zone && (
                      <span className="text-xs text-muted-foreground">({group.table.zone})</span>
                    )}
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
                      {group.orders.length} order{group.orders.length > 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <PrintTableBill orders={group.orders} tableNumber={group.table.number} />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCloseTable(group.table.id, group.table.number)}
                    >
                      Close Table — ₹{tableTotal.toFixed(0)}
                    </Button>
                  </div>
                </div>

                {/* Orders for this table */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.orders.map((order, index) => (
                    <div
                      key={order.id}
                      className="animate-fade-slide-up"
                      style={{ animationDelay: `${index * 60}ms` }}
                    >
                      <OrderCard
                        order={order}
                        currency={currency}
                        onStatusChange={handleStatusChange}
                        onPay={setPaymentOrder}
                        onSplit={setSplitOrder}
                        onTransfer={setTransferOrder}
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : currentList.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <ClipboardList className="h-8 w-8 mb-3 opacity-30" />
          <p className="text-sm font-medium">No orders</p>
          <p className="text-xs">
            {activeTab === "active"
              ? "New orders will appear here in real time"
              : "No orders match the selected filters"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentList.map((order, index) => (
            <div
              key={order.id}
              className="animate-fade-slide-up"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <OrderCard
                order={order}
                currency={currency}
                onStatusChange={handleStatusChange}
                onPay={setPaymentOrder}
                onSplit={setSplitOrder}
              />
            </div>
          ))}
        </div>
      )}

      {/* Payment Dialog */}
      {paymentOrder && (
        <PaymentDialog
          open={!!paymentOrder}
          onOpenChange={(open) => { if (!open) setPaymentOrder(null); }}
          total={paymentOrder.total}
          currency={currency}
          onConfirm={handlePayment}
        />
      )}

      {/* Transfer Dialog */}
      {transferOrder && (
        <TransferDialog
          open={!!transferOrder}
          onOpenChange={(open) => { if (!open) setTransferOrder(null); }}
          currentTableId={transferOrder.table_id}
          tables={tables}
          onTransfer={handleTransfer}
        />
      )}

      {/* Split Bill Dialog */}
      {splitOrder && (
        <SplitBillDialog
          open={!!splitOrder}
          onOpenChange={(open) => { if (!open) setSplitOrder(null); }}
          orderItems={splitOrder.order_items || []}
          total={splitOrder.total}
          currency={currency}
          onSplit={handleSplit}
        />
      )}
    </div>
  );
}
