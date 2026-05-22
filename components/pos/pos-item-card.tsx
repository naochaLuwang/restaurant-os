"use client";

import { cn } from "@/lib/utils";
import { EyeOff } from "lucide-react";
import type { MenuItem } from "@/types/pos";

interface PosItemCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
  onToggleAvailability?: (item: MenuItem) => void;
  currency: string;
  highlighted?: boolean;
  showToggle?: boolean;
}

export function PosItemCard({
  item,
  onSelect,
  onToggleAvailability,
  currency,
  highlighted,
  showToggle,
}: PosItemCardProps) {
  return (
    <div className="relative group">
      <button
        onClick={() => onSelect(item)}
        disabled={!item.available && !showToggle}
        className={cn(
          "flex flex-col bg-card border rounded-lg overflow-hidden text-left transition-all active:scale-[0.97] select-none min-h-0 w-full",
          highlighted
            ? "border-primary ring-2 ring-primary/30"
            : "border-border",
          !item.available && "opacity-50"
        )}
      >
        {item.image_url ? (
          <div className="aspect-[4/3] w-full overflow-hidden bg-muted relative">
            <img
              src={item.image_url}
              alt={item.name}
              className={cn("w-full h-full object-cover", !item.available && "grayscale")}
            />
            {!item.available && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-red-600 px-2 py-0.5 rounded">
                  Sold Out
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="aspect-[4/3] w-full flex items-center justify-center bg-muted/50 relative">
            <span className="text-xl opacity-20">🍽</span>
            {!item.available && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-red-600 px-2 py-0.5 rounded">
                  Sold Out
                </span>
              </div>
            )}
          </div>
        )}
        <div className="flex items-center justify-between gap-1 px-2 py-1.5">
          <span className="text-[11px] font-medium text-foreground leading-tight line-clamp-1 flex-1">
            {item.name}
          </span>
          <span className="text-[11px] font-bold text-primary shrink-0 tabular-nums">
            {currency}{item.price.toFixed(0)}
          </span>
        </div>
      </button>

      {/* Availability toggle (visible when showToggle is on) */}
      {showToggle && onToggleAvailability && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleAvailability(item);
          }}
          className={cn(
            "absolute top-1 right-1 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity",
            item.available
              ? "bg-black/50 text-white hover:bg-black/70"
              : "bg-emerald-600 text-white hover:bg-emerald-700"
          )}
          title={item.available ? "Mark as sold out" : "Mark as available"}
        >
          {item.available ? (
            <EyeOff className="h-3 w-3" />
          ) : (
            <span className="text-[10px] font-bold">✓</span>
          )}
        </button>
      )}
    </div>
  );
}
