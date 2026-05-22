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
import { ArrowRightLeft } from "lucide-react";

interface Table {
  id: string;
  table_number: string;
  zone: string | null;
}

interface TransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentTableId: string;
  tables: Table[];
  onTransfer: (newTableId: string) => void;
}

export function TransferDialog({
  open,
  onOpenChange,
  currentTableId,
  tables,
  onTransfer,
}: TransferDialogProps) {
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  const availableTables = tables.filter((t) => t.id !== currentTableId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer Table</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Move this order to a different table.
          </p>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2 py-4">
          {availableTables.map((table) => {
            const isSelected = selectedTable === table.id;
            return (
              <button
                key={table.id}
                onClick={() => setSelectedTable(table.id)}
                className={cn(
                  "flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all",
                  isSelected
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/50"
                )}
              >
                <span className="text-lg font-bold">T{table.table_number}</span>
                {table.zone && (
                  <span className="text-[10px]">{table.zone}</span>
                )}
              </button>
            );
          })}
        </div>

        <DialogFooter>
          <Button
            onClick={() => {
              if (selectedTable) {
                onTransfer(selectedTable);
                onOpenChange(false);
              }
            }}
            disabled={!selectedTable}
            className="w-full"
          >
            <ArrowRightLeft className="h-4 w-4 mr-1.5" />
            Transfer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
