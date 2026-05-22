"use client";

import { Button } from "@/components/ui/button";
import { PrintReceipt } from "@/components/orders/print-receipt";
import { Clock, ChevronRight, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  modifiers_json: { name: string; price: number }[];
  notes: string | null;
  menu_items?: { name: string } | null;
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

interface KitchenOrderCardProps {
  order: KitchenOrder;
  onAdvance: (orderId: string, newStatus: string) => void;
}

export function KitchenOrderCard({ order, onAdvance }: KitchenOrderCardProps) {
  const minutesAgo = Math.floor(
    (Date.now() - new Date(order.created_at).getTime()) / 60000
  );
  const isUrgent = minutesAgo > 15;
  const isNew = order.status === "new";

  return (
    <div
      className={cn(
        "bg-card border rounded-lg transition-all duration-150",
        isNew
          ? "border-l-2 border-l-primary border-border"
          : "border-l-2 border-l-amber-400 border-border",
        isUrgent && "ring-1 ring-red-300"
      )}
    >
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-xl text-foreground tracking-tight">
              Table {order.tables?.table_number || "?"}
            </span>
            {order.estimated_prep_time && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-medium">
                ~{order.estimated_prep_time}m prep
              </span>
            )}
            {isUrgent && (
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-700 bg-red-50 px-2 py-0.5 rounded">
                <AlertTriangle className="h-3 w-3" />
                Urgent
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {minutesAgo}m
          </div>
        </div>

        <div className="space-y-1.5">
          {order.order_items?.map((item) => (
            <div key={item.id} className="text-sm py-1.5 border-b border-border/50 last:border-0">
              <span className="font-mono font-bold text-primary mr-2">{item.quantity}x</span>
              <span className="font-medium text-foreground">{item.menu_items?.name || "Unknown"}</span>
              {item.modifiers_json && item.modifiers_json.length > 0 && (
                <span className="text-muted-foreground text-xs">
                  {" "}({item.modifiers_json.map((m) => m.name).join(", ")})
                </span>
              )}
              {item.notes && (
                <p className="text-xs text-muted-foreground/70 italic mt-0.5 ml-6">{item.notes}</p>
              )}
            </div>
          ))}
        </div>

        {order.notes && (
          <div className="text-xs bg-amber-50 border border-amber-100 rounded-lg p-2.5 text-amber-800">
            <span className="font-semibold">Note:</span> {order.notes}
          </div>
        )}

        <div className="flex items-center justify-between">
          <PrintReceipt order={order} type="kot" />
          <Button
            size="lg"
            onClick={() => onAdvance(order.id, isNew ? "preparing" : "served")}
          >
            {isNew ? "Start Preparing" : "Mark Served"}
            <ChevronRight className="h-4 w-4 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
