"use client";

import { X, Minus, Plus } from "lucide-react";
import type { CartItem } from "@/types/pos";

interface PosCartItemProps {
  item: CartItem;
  currency: string;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemove: (cartItemId: string) => void;
}

export function PosCartItem({ item, currency, onUpdateQuantity, onRemove }: PosCartItemProps) {
  return (
    <div className="flex items-center gap-2 py-2 px-1 border-b border-border/40 last:border-0">
      <button
        onClick={() => onRemove(item.id)}
        className="text-muted-foreground/40 hover:text-destructive transition-colors shrink-0"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate leading-tight">
          {item.menuItem.name}
        </p>
        <p className="text-[11px] text-muted-foreground tabular-nums">
          {currency}{item.menuItem.price.toFixed(0)} each
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={() => onUpdateQuantity(item.id, -1)}
          className="flex items-center justify-center w-7 h-7 rounded-md bg-muted hover:bg-muted/80 transition-colors"
        >
          <Minus className="h-3 w-3" />
        </button>
        <span className="w-5 text-center text-sm font-semibold tabular-nums">
          {item.quantity}
        </span>
        <button
          onClick={() => onUpdateQuantity(item.id, 1)}
          className="flex items-center justify-center w-7 h-7 rounded-md bg-muted hover:bg-muted/80 transition-colors"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>

      <span className="text-sm font-semibold text-foreground tabular-nums shrink-0 w-14 text-right">
        {currency}{(item.menuItem.price * item.quantity).toFixed(0)}
      </span>
    </div>
  );
}
