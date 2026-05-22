"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Pencil, Trash2, ImageOff, Scan, Box } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  model_url: string | null;
  dietary_tags: string[];
  available: boolean;
  sort_order: number;
}

interface ItemCardProps {
  item: MenuItem;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
  onToggleAvailability: (id: string, available: boolean) => void;
}

export function ItemCard({
  item,
  onEdit,
  onDelete,
  onToggleAvailability,
}: ItemCardProps) {
  return (
    <div className={cn(
      "flex items-start gap-4 p-3.5 bg-muted/30 border border-border/60 rounded-lg transition-all duration-150 hover:border-border/100",
      !item.available && "opacity-60"
    )}>
      {item.image_url ? (
        <Link
          href={`/menu/ar/${item.id}`}
          className="group relative w-14 h-14 rounded-lg overflow-hidden ring-1 ring-border/20 shrink-0"
        >
          <img
            src={item.image_url}
            alt={item.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
            <Scan className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </Link>
      ) : (
        <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center ring-1 ring-border/20 shrink-0">
          <ImageOff className="h-5 w-5 text-muted-foreground/40" />
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h4 className="font-medium text-sm text-foreground">{item.name}</h4>
              {item.model_url && (
                <span className="text-[10px] text-primary bg-primary/10 px-1 py-0.5 rounded" title="3D model available">
                  <Box className="h-3 w-3 inline" />
                </span>
              )}
            </div>
            {item.description && (
              <p className="text-xs text-muted-foreground truncate mt-0.5">{item.description}</p>
            )}
          </div>
          <span className="font-mono text-sm font-semibold text-foreground whitespace-nowrap">
            ${item.price.toFixed(2)}
          </span>
        </div>

        {item.dietary_tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {item.dietary_tags.map((tag) => (
              <span key={tag} className="text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {item.model_url && (
          <Link href={`/menu/ar/${item.id}`}>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary">
              <Box className="h-3.5 w-3.5" />
            </Button>
          </Link>
        )}
        <Switch
          checked={item.available}
          onCheckedChange={(checked) => onToggleAvailability(item.id, checked)}
        />
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(item)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onDelete(item)}>
          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
        </Button>
      </div>
    </div>
  );
}
