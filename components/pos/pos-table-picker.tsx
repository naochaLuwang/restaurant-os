"use client";

import { cn } from "@/lib/utils";
import { X } from "lucide-react";

interface Table {
  id: string;
  table_number: string;
  zone: string | null;
}

interface PosTablePickerProps {
  tables: Table[];
  selectedTableId: string | null;
  onSelect: (tableId: string | null) => void;
}

export function PosTablePicker({ tables, selectedTableId, onSelect }: PosTablePickerProps) {
  if (tables.length === 0) {
    return (
      <p className="text-xs text-muted-foreground px-1">No tables configured</p>
    );
  }

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
      {tables.map((table) => {
        const isSelected = selectedTableId === table.id;
        return (
          <button
            key={table.id}
            onClick={() => onSelect(isSelected ? null : table.id)}
            className={cn(
              "flex items-center gap-1 shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
              isSelected
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            <span>{table.table_number}</span>
            {table.zone && (
              <span className="text-[10px] opacity-70">{table.zone}</span>
            )}
            {isSelected && <X className="h-3 w-3 ml-0.5" />}
          </button>
        );
      })}
    </div>
  );
}
