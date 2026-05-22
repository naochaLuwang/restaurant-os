"use client";

import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "./order-status-badge";
import { PrintReceipt } from "./print-receipt";
import { Clock, ChevronRight, CreditCard, Scissors, Tag, ArrowRightLeft, Store, ShoppingBag, Bike } from "lucide-react";
import { cn } from "@/lib/utils";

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
  order_type?: string;
  subtotal: number;
  tax: number;
  total: number;
  discount_type: string | null;
  discount_value: number;
  payment_method: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  delivery_address?: string | null;
  notes: string | null;
  created_at: string;
  tables?: { table_number: string; zone: string | null } | null;
  order_items?: OrderItem[];
}

interface OrderCardProps {
  order: Order;
  currency?: string;
  onStatusChange: (orderId: string, newStatus: string) => void;
  onPay?: (order: Order) => void;
  onSplit?: (order: Order) => void;
  onTransfer?: (order: Order) => void;
}

const nextStatusMap: Record<string, string> = {
  new: "preparing",
  preparing: "served",
};

const nextStatusLabel: Record<string, string> = {
  new: "Accept",
  preparing: "Serve",
};

export function OrderCard({ order, currency = "₹", onStatusChange, onPay, onSplit, onTransfer }: OrderCardProps) {
  const timeAgo = getTimeAgo(order.created_at);
  const nextStatus = nextStatusMap[order.status];
  const isNew = order.status === "new";

  // Calculate discount amount for display
  let discountAmount = 0;
  if (order.discount_type && order.discount_value > 0) {
    if (order.discount_type === "flat") {
      discountAmount = order.discount_value;
    } else {
      discountAmount = (order.subtotal * order.discount_value) / 100;
    }
  }

  return (
    <div
      className={cn(
        "bg-card border border-border rounded-lg card-hover",
        isNew && "border-l-2 border-l-primary"
      )}
    >
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {order.order_type === "takeaway" ? (
              <span className="flex items-center gap-1 font-semibold text-lg text-foreground tracking-tight">
                <ShoppingBag className="h-4 w-4 text-amber-600" />
                Takeaway
              </span>
            ) : order.order_type === "delivery" ? (
              <span className="flex items-center gap-1 font-semibold text-lg text-foreground tracking-tight">
                <Bike className="h-4 w-4 text-blue-600" />
                Delivery
                {order.customer_name && (
                  <span className="text-xs text-muted-foreground font-normal ml-1">
                    — {order.customer_name}
                  </span>
                )}
              </span>
            ) : (
              <>
                <span className="font-semibold text-lg text-foreground tracking-tight">
                  Table {order.tables?.table_number || "?"}
                </span>
                {order.tables?.zone && (
                  <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {order.tables.zone}
                  </span>
                )}
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {order.payment_method && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-medium capitalize">
                {order.payment_method}
              </span>
            )}
            <OrderStatusBadge status={order.status} />
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          {timeAgo}
        </div>

        {order.order_items && order.order_items.length > 0 ? (
          <div className="space-y-1">
            {order.order_items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm py-1.5 border-b border-border/50 last:border-0">
                <div className="min-w-0">
                  <span className="font-medium text-foreground">{item.menu_items?.name || "Unknown"}</span>
                  <span className="text-muted-foreground text-xs ml-1.5">{item.quantity}x</span>
                  {item.modifiers_json && item.modifiers_json.length > 0 && (
                    <span className="text-muted-foreground text-xs">
                      {" "}({item.modifiers_json.map((m) => m.name).join(", ")})
                    </span>
                  )}
                  {item.notes && (
                    <p className="text-xs text-muted-foreground/70 italic mt-0.5">
                      {item.notes}
                    </p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground font-mono whitespace-nowrap ml-2">
                  {currency}{(item.unit_price * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No items</p>
        )}

        {order.notes && (
          <div className="text-xs bg-amber-50 border border-amber-100 rounded-lg p-2.5 text-amber-800">
            <span className="font-semibold">Note:</span> {order.notes}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div>
            <span className="font-semibold text-xl text-foreground tracking-tight">
              {currency}{order.total.toFixed(2)}
            </span>
            {discountAmount > 0 && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-600 mt-0.5">
                <Tag className="h-2.5 w-2.5" />
                {order.discount_type === "percent"
                  ? `${order.discount_value}% off (-${currency}${discountAmount.toFixed(2)})`
                  : `${currency}${discountAmount.toFixed(2)} off`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <PrintReceipt order={order} type="kot" />
            <PrintReceipt order={order} type="bill" />
            {onTransfer && order.status !== "closed" && order.status !== "cancelled" && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground h-7 px-2"
                onClick={() => onTransfer(order)}
              >
                <ArrowRightLeft className="h-3.5 w-3.5 mr-1" />
                Transfer
              </Button>
            )}
            {order.status === "served" && onSplit && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground h-7 px-2"
                onClick={() => onSplit(order)}
              >
                <Scissors className="h-3.5 w-3.5 mr-1" />
                Split
              </Button>
            )}
            {order.status === "served" && onPay && (
              <Button
                size="sm"
                onClick={() => onPay(order)}
              >
                <CreditCard className="h-3.5 w-3.5 mr-1" />
                Pay
              </Button>
            )}
            {order.status !== "served" && order.status !== "closed" && order.status !== "cancelled" && nextStatus && (
              <Button
                size="sm"
                onClick={() => onStatusChange(order.id, nextStatus)}
              >
                {nextStatusLabel[order.status]}
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            )}
            {order.status === "new" && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => onStatusChange(order.id, "cancelled")}
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function getTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString();
}
