"use client";

import { cn } from "@/lib/utils";
import { Clock, Users, ChevronRight } from "lucide-react";

export interface TableWithStatus {
  id: string;
  table_number: string;
  zone: string | null;
  merged_group: string | null;
  status: "free" | "occupied" | "busy";
  openOrderCount: number;
  totalAmount: number;
  elapsedMinutes: number | null;
  mergedWith: string[]; // table numbers of merged tables
}

interface TableFloorCardProps {
  table: TableWithStatus;
  currency: string;
  onSelect: (table: TableWithStatus) => void;
  selected?: boolean;
}

const statusConfig = {
  free: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    badge: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
    label: "Free",
  },
  occupied: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    badge: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
    label: "Occupied",
  },
  busy: {
    bg: "bg-red-50",
    border: "border-red-200",
    badge: "bg-red-100 text-red-700",
    dot: "bg-red-500",
    label: "Busy",
  },
};

function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function TableFloorCard({ table, currency, onSelect, selected }: TableFloorCardProps) {
  const config = statusConfig[table.status];

  return (
    <button
      onClick={() => onSelect(table)}
      className={cn(
        "flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all active:scale-[0.97] min-h-[120px]",
        config.bg,
        config.border,
        selected && "ring-2 ring-primary ring-offset-2"
      )}
    >
      {/* Table number */}
      <span className="text-2xl font-bold text-foreground tracking-tight">
        T{table.table_number}
      </span>

      {/* Zone */}
      {table.zone && (
        <span className="text-[10px] text-muted-foreground mt-0.5">{table.zone}</span>
      )}

      {/* Status badge */}
      <span className={cn("flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full text-[10px] font-semibold", config.badge)}>
        <span className={cn("w-1.5 h-1.5 rounded-full", config.dot)} />
        {config.label}
      </span>

      {/* Info row */}
      {table.status !== "free" && (
        <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground">
          {table.elapsedMinutes !== null && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatTime(table.elapsedMinutes)}
            </span>
          )}
          {table.openOrderCount > 0 && (
            <span className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              {table.openOrderCount} order{table.openOrderCount > 1 ? "s" : ""}
            </span>
          )}
          {table.totalAmount > 0 && (
            <span className="font-semibold tabular-nums">
              {currency}{table.totalAmount.toFixed(0)}
            </span>
          )}
        </div>
      )}

      {/* Merged indicator */}
      {table.mergedWith.length > 0 && (
        <div className="flex items-center gap-1 mt-1.5">
          <Users className="h-3 w-3 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">
            +{table.mergedWith.join(", ")}
          </span>
        </div>
      )}
    </button>
  );
}
