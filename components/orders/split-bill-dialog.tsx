"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Scissors, Minus, Plus } from "lucide-react";

interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  menu_items?: { name: string } | null;
}

interface SplitBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderItems: OrderItem[];
  total: number;
  currency: string;
  onSplit: (splitCount: number) => void;
}

export function SplitBillDialog({
  open,
  onOpenChange,
  orderItems,
  total,
  currency,
  onSplit,
}: SplitBillDialogProps) {
  const [splitCount, setSplitCount] = useState(2);

  const perPerson = total / splitCount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Split Bill</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Split counter */}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setSplitCount(Math.max(2, splitCount - 1))}
              className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="text-center">
              <p className="text-3xl font-bold text-foreground tabular-nums">{splitCount}</p>
              <p className="text-xs text-muted-foreground">people</p>
            </div>
            <button
              onClick={() => setSplitCount(Math.min(10, splitCount + 1))}
              className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Per person amount */}
          <div className="text-center py-3 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Each person pays</p>
            <p className="text-3xl font-bold text-primary tabular-nums">
              {currency}{perPerson.toFixed(2)}
            </p>
          </div>

          {/* Items summary */}
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {orderItems.map((item) => (
              <div key={item.id} className="flex justify-between text-xs text-muted-foreground">
                <span>{item.quantity}x {item.menu_items?.name || "Unknown"}</span>
                <span className="tabular-nums">{currency}{(item.unit_price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onSplit(splitCount)} className="w-full h-11">
            <Scissors className="h-4 w-4 mr-1.5" />
            Split into {splitCount} Bills
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
