"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PosCartItem } from "./pos-cart-item";
import { PosTablePicker } from "./pos-table-picker";
import { PosUpsell } from "./pos-upsell";
import { PosQuickNotes } from "./pos-quick-notes";
import { ShoppingCart, FileText, Tag, X, Store, ShoppingBag, Bike, User, Phone, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CartItem, Table, MenuItem } from "@/types/pos";
import type { OrderType } from "@/app/dashboard/pos/page";

const orderTypeConfig = {
  "walk-in": { label: "Walk-in", icon: Store, color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  "takeaway": { label: "Takeaway", icon: ShoppingBag, color: "bg-amber-100 text-amber-700 border-amber-200" },
  "delivery": { label: "Delivery", icon: Bike, color: "bg-blue-100 text-blue-700 border-blue-200" },
};

interface PosCartProps {
  cart: CartItem[];
  orderType: OrderType;
  selectedTableId: string | null;
  tables: Table[];
  settings: { tax_rate: number; currency: string };
  submitting: boolean;
  openOrderCount: number;
  menuItems: MenuItem[];
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  onAddItem: (item: MenuItem) => void;
  onOrderTypeChange: (type: OrderType) => void;
  onTableChange: (tableId: string | null) => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onSubmit: (discount: { type: "flat" | "percent"; value: number } | null) => void;
  onClear: () => void;
  onCustomerNameChange: (name: string) => void;
  onCustomerPhoneChange: (phone: string) => void;
  onDeliveryAddressChange: (address: string) => void;
}

export function PosCart({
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
  onAddItem,
  onOrderTypeChange,
  onTableChange,
  onUpdateQuantity,
  onRemoveItem,
  onSubmit,
  onClear,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onDeliveryAddressChange,
}: PosCartProps) {
  const [showDiscount, setShowDiscount] = useState(false);
  const [discountType, setDiscountType] = useState<"flat" | "percent">("flat");
  const [discountValue, setDiscountValue] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [selectedNotes, setSelectedNotes] = useState<string[]>([]);

  const { subtotal, discount, tax, total } = useMemo(() => {
    const sub = cart.reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0);

    let disc = 0;
    if (showDiscount && discountValue) {
      const val = parseFloat(discountValue) || 0;
      if (discountType === "flat") {
        disc = Math.min(val, sub);
      } else {
        disc = (sub * Math.min(val, 100)) / 100;
      }
    }

    const afterDiscount = sub - disc;
    const t = afterDiscount * (settings.tax_rate / 100);
    return { subtotal: sub, discount: disc, tax: t, total: afterDiscount + t };
  }, [cart, settings.tax_rate, showDiscount, discountType, discountValue]);

  const selectedTable = tables.find((t) => t.id === selectedTableId);

  function toggleNote(note: string) {
    setSelectedNotes((prev) =>
      prev.includes(note) ? prev.filter((n) => n !== note) : [...prev, note]
    );
  }

  function handleSubmit() {
    const discount = showDiscount && discountValue
      ? { type: discountType, value: parseFloat(discountValue) || 0 }
      : null;
    onSubmit(discount);
    setSelectedNotes([]);
    setShowNotes(false);
  }

  const canSubmit = orderType === "walk-in"
    ? !!selectedTableId
    : orderType === "delivery"
      ? !!deliveryAddress.trim()
      : true;

  return (
    <div className="flex flex-col h-full">
      {/* Order Type Tabs */}
      <div className="flex border-b border-border shrink-0">
        {(Object.keys(orderTypeConfig) as OrderType[]).map((type) => {
          const config = orderTypeConfig[type];
          const Icon = config.icon;
          const isActive = orderType === type;
          return (
            <button
              key={type}
              onClick={() => onOrderTypeChange(type)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all border-b-2",
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {config.label}
            </button>
          );
        })}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Order</span>
          {orderType === "walk-in" && selectedTable && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
              T{selectedTable.table_number}
            </span>
          )}
          {orderType === "takeaway" && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
              Takeaway
            </span>
          )}
          {orderType === "delivery" && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
              Delivery
            </span>
          )}
          {cart.length > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-muted text-muted-foreground">
              {cart.reduce((s, i) => s + i.quantity, 0)}
            </span>
          )}
        </div>
        {cart.length > 0 && (
          <button
            onClick={onClear}
            className="text-xs text-muted-foreground hover:text-destructive transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Customer Info (for takeaway/delivery) */}
      {(orderType === "takeaway" || orderType === "delivery") && (
        <div className="px-4 py-3 border-b border-border space-y-2 shrink-0">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => onCustomerNameChange(e.target.value)}
                placeholder="Customer name"
                className="w-full h-8 pl-8 pr-2 text-xs bg-muted/50 border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="relative w-32">
              <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => onCustomerPhoneChange(e.target.value)}
                placeholder="Phone"
                className="w-full h-8 pl-8 pr-2 text-xs bg-muted/50 border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
          {orderType === "delivery" && (
            <div className="relative">
              <MapPin className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <textarea
                value={deliveryAddress}
                onChange={(e) => onDeliveryAddressChange(e.target.value)}
                placeholder="Delivery address *"
                rows={2}
                className="w-full pl-8 pr-2 py-1.5 text-xs bg-muted/50 border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-ring resize-none"
              />
            </div>
          )}
        </div>
      )}

      {/* Open orders indicator (walk-in only) */}
      {orderType === "walk-in" && selectedTableId && openOrderCount > 0 && (
        <div className="px-4 py-2 bg-blue-50 border-b border-blue-200 shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="h-3 w-3 text-blue-600" />
            <p className="text-[11px] text-blue-700 font-medium">
              {openOrderCount} open order{openOrderCount > 1 ? "s" : ""} on this table
            </p>
          </div>
        </div>
      )}

      {/* Table picker (walk-in only) */}
      {orderType === "walk-in" && (
        <div className="px-4 py-2 border-b border-border shrink-0">
          <PosTablePicker
            tables={tables}
            selectedTableId={selectedTableId}
            onSelect={onTableChange}
          />
        </div>
      )}

      {/* Cart items */}
      <div className="flex-1 overflow-hidden px-3 py-2">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <ShoppingCart className="h-8 w-8 mb-2 opacity-20" />
            <p className="text-xs">Tap items to add</p>
          </div>
        ) : (
          <div className="space-y-0">
            {cart.slice(0, 12).map((item) => (
              <PosCartItem
                key={item.id}
                item={item}
                currency={settings.currency}
                onUpdateQuantity={onUpdateQuantity}
                onRemove={onRemoveItem}
              />
            ))}
          </div>
        )}
      </div>

      {/* Upsell suggestions */}
      {cart.length > 0 && (
        <PosUpsell
          cart={cart}
          menuItems={menuItems}
          currency={settings.currency}
          onAddItem={onAddItem}
        />
      )}

      {/* Quick Notes */}
      {cart.length > 0 && (
        <div className="px-3 pt-2 shrink-0">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors mb-1.5"
          >
            <span>Quick notes</span>
            {selectedNotes.length > 0 && (
              <span className="px-1 py-0.5 text-[9px] font-bold bg-primary/10 text-primary rounded">
                {selectedNotes.length}
              </span>
            )}
          </button>
          {showNotes && (
            <PosQuickNotes
              selectedNotes={selectedNotes}
              onToggle={toggleNote}
            />
          )}
          {!showNotes && selectedNotes.length > 0 && (
            <p className="text-[10px] text-muted-foreground italic truncate">
              {selectedNotes.join(", ")}
            </p>
          )}
        </div>
      )}

      {/* Discount */}
      {cart.length > 0 && (
        <div className="px-3 pb-2 shrink-0">
          {showDiscount ? (
            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
              <div className="flex gap-1">
                <button
                  onClick={() => setDiscountType("flat")}
                  className={cn(
                    "px-2 py-1 text-[10px] font-medium rounded transition-all",
                    discountType === "flat"
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground"
                  )}
                >
                  {settings.currency}
                </button>
                <button
                  onClick={() => setDiscountType("percent")}
                  className={cn(
                    "px-2 py-1 text-[10px] font-medium rounded transition-all",
                    discountType === "percent"
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground"
                  )}
                >
                  %
                </button>
              </div>
              <input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder="0"
                className="flex-1 h-7 px-2 text-xs bg-background border border-border rounded focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <button
                onClick={() => { setShowDiscount(false); setDiscountValue(""); }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowDiscount(true)}
              className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <Tag className="h-3 w-3" />
              Add discount
            </button>
          )}
        </div>
      )}

      {/* Summary & Submit */}
      {cart.length > 0 && (
        <div className="border-t border-border px-4 py-3 space-y-1.5 shrink-0">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums">{settings.currency}{subtotal.toFixed(2)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-xs text-emerald-600">
              <span>Discount</span>
              <span className="tabular-nums">-{settings.currency}{discount.toFixed(2)}</span>
            </div>
          )}
          {settings.tax_rate > 0 && (
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Tax ({settings.tax_rate}%)</span>
              <span className="tabular-nums">{settings.currency}{tax.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-foreground pt-1.5 border-t border-border/50">
            <span>Total</span>
            <span className="tabular-nums">{settings.currency}{total.toFixed(2)}</span>
          </div>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !canSubmit}
            className="w-full h-11 mt-2 text-sm font-semibold"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                Placing...
              </span>
            ) : !canSubmit ? (
              orderType === "walk-in" ? "Select a table first" : "Enter delivery address"
            ) : (
              `Place Order — ${settings.currency}${total.toFixed(0)}`
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
