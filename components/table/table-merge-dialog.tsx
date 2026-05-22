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
import { Users } from "lucide-react";

interface Table {
  id: string;
  table_number: string;
  zone: string | null;
  merged_group: string | null;
}

interface TableMergeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tables: Table[];
  onMerge: (tableIds: string[]) => void;
}

export function TableMergeDialog({
  open,
  onOpenChange,
  tables,
  onMerge,
}: TableMergeDialogProps) {
  const [selected, setSelected] = useState<string[]>([]);

  // Only show tables that are NOT already merged
  const availableTables = tables.filter((t) => !t.merged_group);

  function toggleTable(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleMerge() {
    if (selected.length < 2) return;
    onMerge(selected);
    setSelected([]);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Merge Tables</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Select 2 or more tables to merge for a large group.
          </p>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2 py-4">
          {availableTables.map((table) => {
            const isSelected = selected.includes(table.id);
            return (
              <button
                key={table.id}
                onClick={() => toggleTable(table.id)}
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

        {selected.length > 0 && (
          <p className="text-xs text-muted-foreground text-center">
            {selected.length} tables selected
          </p>
        )}

        <DialogFooter>
          <Button
            onClick={handleMerge}
            disabled={selected.length < 2}
            className="w-full"
          >
            <Users className="h-4 w-4 mr-1.5" />
            Merge {selected.length > 0 ? `${selected.length} Tables` : "Tables"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
