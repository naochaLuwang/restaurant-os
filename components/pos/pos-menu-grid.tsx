"use client";

import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { PosItemCard } from "./pos-item-card";
import type { Category, MenuItem } from "@/types/pos";

interface PosMenuGridProps {
  categories: Category[];
  menuItems: MenuItem[];
  selectedCategoryId: string;
  onCategoryChange: (categoryId: string) => void;
  onItemSelect: (item: MenuItem) => void;
  onToggleAvailability?: (item: MenuItem) => void;
  currency: string;
  highlightIndex: number;
  searchActive: boolean;
  showManageMode?: boolean;
}

export function PosMenuGrid({
  categories,
  menuItems,
  selectedCategoryId,
  onCategoryChange,
  onItemSelect,
  onToggleAvailability,
  currency,
  highlightIndex,
  searchActive,
  showManageMode,
}: PosMenuGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (highlightIndex >= 0 && itemRefs.current[highlightIndex]) {
      itemRefs.current[highlightIndex]?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [highlightIndex]);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Category pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none shrink-0">
        <button
          onClick={() => onCategoryChange("all")}
          className={cn(
            "shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
            selectedCategoryId === "all"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:text-foreground"
          )}
        >
          All
        </button>
        {categories.map((cat, i) => (
          <button
            key={cat.id}
            onClick={() => onCategoryChange(cat.id)}
            className={cn(
              "shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
              selectedCategoryId === cat.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {cat.name}
            <span className="ml-1 opacity-40">{i + 1}</span>
          </button>
        ))}
      </div>

      {/* Item grid */}
      {menuItems.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <p className="text-sm">
            {searchActive ? "No items match your search" : "No items"}
          </p>
        </div>
      ) : (
        <div
          ref={gridRef}
          className="flex-1 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-5 xl:grid-cols-6 gap-2 content-start overflow-hidden"
        >
          {menuItems.slice(0, 30).map((item, index) => (
            <div
              key={item.id}
              ref={(el) => { itemRefs.current[index] = el; }}
            >
              <PosItemCard
                item={item}
                onSelect={onItemSelect}
                onToggleAvailability={onToggleAvailability}
                currency={currency}
                highlighted={index === highlightIndex}
                showToggle={showManageMode}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
