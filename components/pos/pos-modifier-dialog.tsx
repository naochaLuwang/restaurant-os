"use client";

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Minus, Plus, Check } from "lucide-react";

import type { MenuItem, SelectedModifier } from "@/types/pos";
export type { SelectedModifier } from "@/types/pos";

interface PosModifierDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: MenuItem;
  currency: string;
  onConfirm: (selectedModifiers: SelectedModifier[], quantity: number, notes: string) => void;
}

export function PosModifierDialog({
  open,
  onOpenChange,
  item,
  currency,
  onConfirm,
}: PosModifierDialogProps) {
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  // Initialize selections when item changes
  useMemo(() => {
    if (item) {
      const initial: Record<string, string[]> = {};
      for (const group of item.modifier_groups) {
        if (group.min_selection >= 1 && group.max_selection === 1) {
          // Auto-select first modifier for required single-select groups
          initial[group.id] = group.modifiers.length > 0 ? [group.modifiers[0].id] : [];
        } else {
          initial[group.id] = [];
        }
      }
      setSelections(initial);
      setQuantity(1);
      setNotes("");
    }
  }, [item]);

  function toggleModifier(groupId: string, modifierId: string, maxSelection: number) {
    setSelections((prev) => {
      const current = prev[groupId] || [];
      const isSelected = current.includes(modifierId);

      if (maxSelection === 1) {
        // Single-select: replace
        return { ...prev, [groupId]: isSelected ? [] : [modifierId] };
      }

      // Multi-select: toggle
      if (isSelected) {
        return { ...prev, [groupId]: current.filter((id) => id !== modifierId) };
      }
      if (current.length >= maxSelection) {
        return prev; // Don't exceed max
      }
      return { ...prev, [groupId]: [...current, modifierId] };
    });
  }

  function isValid(): boolean {
    for (const group of item.modifier_groups) {
      const selected = selections[group.id] || [];
      if (selected.length < group.min_selection) return false;
      if (selected.length > group.max_selection) return false;
    }
    return true;
  }

  function handleConfirm() {
    if (!isValid()) return;

    const allSelected: SelectedModifier[] = [];
    for (const group of item.modifier_groups) {
      for (const modId of selections[group.id] || []) {
        const mod = group.modifiers.find((m) => m.id === modId);
        if (mod) {
          allSelected.push({
            modifierId: mod.id,
            name: mod.name,
            priceAdjustment: mod.price_adjustment,
          });
        }
      }
    }

    onConfirm(allSelected, quantity, notes);
    onOpenChange(false);
  }

  const modifierTotal = useMemo(() => {
    let total = 0;
    for (const group of item.modifier_groups) {
      for (const modId of selections[group.id] || []) {
        const mod = group.modifiers.find((m) => m.id === modId);
        if (mod) total += mod.price_adjustment;
      }
    }
    return total;
  }, [item, selections]);

  const lineTotal = (item.price + modifierTotal) * quantity;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item.name}</DialogTitle>
          <p className="text-sm text-muted-foreground">
            {currency}{item.price.toFixed(2)} base price
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Modifier groups */}
          {item.modifier_groups.map((group) => {
            const selected = selections[group.id] || [];
            return (
              <div key={group.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-foreground">
                    {group.name}
                  </h4>
                  <span className="text-[11px] text-muted-foreground">
                    {group.min_selection > 0 && group.max_selection === group.min_selection
                      ? `Select exactly ${group.min_selection}`
                      : group.min_selection > 0
                        ? `Select ${group.min_selection}-${group.max_selection}`
                        : group.max_selection > 1
                          ? `Up to ${group.max_selection}`
                          : "Optional"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {group.modifiers.map((mod) => {
                    const isSelected = selected.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        onClick={() => toggleModifier(group.id, mod.id, group.max_selection)}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all active:scale-[0.97]",
                          isSelected
                            ? "border-primary bg-primary/10 text-foreground"
                            : "border-border bg-card text-foreground hover:border-primary/50"
                        )}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
                        <span>{mod.name}</span>
                        {mod.price_adjustment !== 0 && (
                          <span className="text-xs text-muted-foreground">
                            {mod.price_adjustment > 0 ? "+" : ""}
                            {currency}{mod.price_adjustment.toFixed(2)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Quantity */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground">Quantity</h4>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="flex items-center justify-center w-9 h-9 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-lg font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="flex items-center justify-center w-9 h-9 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Item notes */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground">Notes</h4>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Special instructions..."
              className="min-h-[50px] text-sm resize-none"
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            onClick={handleConfirm}
            disabled={!isValid()}
            className="w-full h-11"
          >
            Add to Order — {currency}{lineTotal.toFixed(2)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
