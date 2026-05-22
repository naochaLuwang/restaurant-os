"use client";

import { cn } from "@/lib/utils";

const QUICK_NOTES = [
  "No onion",
  "No garlic",
  "Extra spicy",
  "Less spicy",
  "Less oil",
  "Extra cheese",
  "No ice",
  "Well done",
  "Medium rare",
  "Extra sauce",
  "No cilantro",
  "Gluten free",
];

interface PosQuickNotesProps {
  selectedNotes: string[];
  onToggle: (note: string) => void;
}

export function PosQuickNotes({ selectedNotes, onToggle }: PosQuickNotesProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {QUICK_NOTES.map((note) => {
        const isSelected = selectedNotes.includes(note);
        return (
          <button
            key={note}
            onClick={() => onToggle(note)}
            className={cn(
              "px-2.5 py-1 text-[11px] font-medium rounded-full transition-all active:scale-[0.97]",
              isSelected
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {note}
          </button>
        );
      })}
    </div>
  );
}
