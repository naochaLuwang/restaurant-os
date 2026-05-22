"use client";

import { useEffect, useState } from "react";
import { fetchPairings, type Pairing } from "@/lib/upsell";
import { cn } from "@/lib/utils";
import { Sparkles, Plus, X } from "lucide-react";
import type { MenuItem, CartItem } from "@/types/pos";

interface PosUpsellProps {
  cart: CartItem[];
  menuItems: MenuItem[];
  currency: string;
  onAddItem: (item: MenuItem) => void;
}

export function PosUpsell({ cart, menuItems, currency, onAddItem }: PosUpsellProps) {
  const [pairings, setPairings] = useState<Map<string, Pairing[]>>(new Map());
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchPairings().then(setPairings);
  }, []);

  // Get suggestions based on cart items
  const suggestions = new Map<string, { itemName: string; confidence: number }>();

  for (const cartItem of cart) {
    const itemPairings = pairings.get(cartItem.menuItem.id) || [];
    for (const pairing of itemPairings) {
      // Don't suggest items already in cart
      const alreadyInCart = cart.some((ci) => ci.menuItem.id === pairing.itemId);
      if (alreadyInCart) continue;
      if (dismissed.has(pairing.itemId)) continue;

      const existing = suggestions.get(pairing.itemId);
      if (!existing || pairing.confidence > existing.confidence) {
        suggestions.set(pairing.itemId, {
          itemName: pairing.itemName,
          confidence: pairing.confidence,
        });
      }
    }
  }

  const sortedSuggestions = Array.from(suggestions.entries())
    .sort((a, b) => b[1].confidence - a[1].confidence)
    .slice(0, 4);

  if (sortedSuggestions.length === 0) return null;

  return (
    <div className="px-3 py-2 border-t border-border shrink-0">
      <div className="flex items-center gap-1.5 mb-2">
        <Sparkles className="h-3 w-3 text-amber-500" />
        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          Frequently ordered together
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {sortedSuggestions.map(([itemId, { itemName, confidence }]) => {
          const menuItem = menuItems.find((m) => m.id === itemId);
          if (!menuItem) return null;

          return (
            <button
              key={itemId}
              onClick={() => onAddItem(menuItem)}
              className="group flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-xs hover:bg-amber-100 transition-all active:scale-[0.97]"
            >
              <Plus className="h-3 w-3 text-amber-600 shrink-0" />
              <span className="text-amber-900 font-medium">{itemName}</span>
              <span className="text-amber-600 text-[10px]">{confidence}%</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDismissed((prev) => new Set([...prev, itemId]));
                }}
                className="ml-0.5 text-amber-400 hover:text-amber-600 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </button>
          );
        })}
      </div>
    </div>
  );
}
