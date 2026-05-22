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
import { CreditCard, Banknote, Smartphone, MoreHorizontal } from "lucide-react";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  total: number;
  currency: string;
  onConfirm: (method: string, paidAmount: number) => void;
}

const methods = [
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "other", label: "Other", icon: MoreHorizontal },
];

export function PaymentDialog({
  open,
  onOpenChange,
  total,
  currency,
  onConfirm,
}: PaymentDialogProps) {
  const [selectedMethod, setSelectedMethod] = useState("cash");
  const [paidAmount, setPaidAmount] = useState(total.toFixed(2));

  function handleConfirm() {
    onConfirm(selectedMethod, parseFloat(paidAmount) || total);
    onOpenChange(false);
  }

  const paid = parseFloat(paidAmount) || 0;
  const change = paid - total;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Collect Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Total */}
          <div className="text-center py-3 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Total Amount</p>
            <p className="text-3xl font-bold text-foreground tabular-nums">
              {currency}{total.toFixed(2)}
            </p>
          </div>

          {/* Payment method */}
          <div className="grid grid-cols-4 gap-2">
            {methods.map((method) => (
              <button
                key={method.id}
                onClick={() => setSelectedMethod(method.id)}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all",
                  selectedMethod === method.id
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground hover:border-primary/50"
                )}
              >
                <method.icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{method.label}</span>
              </button>
            ))}
          </div>

          {/* Amount paid */}
          {selectedMethod === "cash" && (
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">Amount Received</label>
              <input
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full h-10 px-3 text-lg font-semibold text-center bg-muted border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring tabular-nums"
              />
              {change > 0 && (
                <p className="text-xs text-center text-emerald-600 font-medium">
                  Change: {currency}{change.toFixed(2)}
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button onClick={handleConfirm} className="w-full h-11">
            Confirm Payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
