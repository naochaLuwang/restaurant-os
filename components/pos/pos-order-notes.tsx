"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, ChevronDown, ChevronUp } from "lucide-react";

interface PosOrderNotesProps {
  notes: string;
  onChange: (notes: string) => void;
}

export function PosOrderNotes({ notes, onChange }: PosOrderNotesProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-t border-border pt-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <div className="flex items-center gap-1.5">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>{notes ? "Order notes" : "Add order notes"}</span>
        </div>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" />
        )}
      </button>
      {!expanded && notes && (
        <p className="text-xs text-muted-foreground mt-1 italic truncate">
          {notes}
        </p>
      )}
      {expanded && (
        <Textarea
          value={notes}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Special instructions for this order..."
          className="mt-2 min-h-[60px] text-xs resize-none"
          rows={2}
        />
      )}
    </div>
  );
}
