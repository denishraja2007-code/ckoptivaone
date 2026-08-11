import { useState } from "react";
import { CalendarDays, Move } from "lucide-react";

import { YEARS } from "@/lib/academics";

const CARD_THEMES = {
  "FIRST YEAR":
    "from-orange-500/10 to-amber-500/10 border-orange-500/20 text-orange-600 hover:border-orange-500/50 hover:bg-orange-500/20",
  "SECOND YEAR":
    "from-rose-500/10 to-pink-500/10 border-rose-500/20 text-rose-600 hover:border-rose-500/50 hover:bg-rose-500/20",
  "THIRD YEAR":
    "from-blue-500/10 to-indigo-500/10 border-blue-500/20 text-blue-600 hover:border-blue-500/50 hover:bg-blue-500/20",
  "FOURTH YEAR":
    "from-emerald-500/10 to-teal-500/10 border-emerald-500/20 text-emerald-600 hover:border-emerald-500/50 hover:bg-emerald-500/20",
};

const DROPPED_THEMES = {
  "FIRST YEAR":
    "bg-orange-500/10 border-orange-500 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400",
  "SECOND YEAR":
    "bg-rose-500/10 border-rose-500 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400",
  "THIRD YEAR":
    "bg-blue-500/10 border-blue-500 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
  "FOURTH YEAR":
    "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
};

export function YearSelector({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  const onDragStart = (e: React.DragEvent, year: string) => {
    if (disabled) return;
    e.dataTransfer.setData("text/plain", year);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (e: React.DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  const onDrop = (e: React.DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragOver(false);
    const year = e.dataTransfer.getData("text/plain");
    if ((YEARS as readonly string[]).includes(year)) {
      onChange(year);
    }
  };

  const handleCardClick = (year: string) => {
    if (disabled) return;
    onChange(year);
  };

  return (
    <div className={`space-y-4 ${disabled ? "opacity-60 pointer-events-none" : ""}`}>
      {/* Draggable Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {YEARS.map((y) => {
          const isSelected = value === y;
          const theme = CARD_THEMES[y];
          return (
            <div
              key={y}
              draggable={!disabled}
              onDragStart={(e) => onDragStart(e, y)}
              onClick={() => handleCardClick(y)}
              className={`group relative flex cursor-grab flex-col justify-between rounded-xl border bg-gradient-to-br p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)] active:cursor-grabbing ${
                isSelected ? "ring-2 ring-ring shadow-[var(--shadow-card)]" : ""
              } ${theme}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-card text-foreground shadow-sm">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-muted-foreground flex items-center gap-1">
                  <Move className="h-3 w-3" /> Drag
                </span>
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider">{y}</p>
            </div>
          );
        })}
      </div>

      {/* Droppable Zone */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`flex h-20 w-full items-center justify-center rounded-xl border-2 border-dashed transition-all duration-200 ${
          isDragOver
            ? "border-primary bg-primary-soft/50 scale-[1.01] shadow-[var(--shadow-card)]"
            : value
              ? `${DROPPED_THEMES[value as keyof typeof DROPPED_THEMES]} border-solid`
              : "border-border bg-card hover:bg-muted/30"
        }`}
      >
        {value ? (
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Selected Year Slot
            </span>
            <span className="text-sm font-bold uppercase tracking-wider">{value}</span>
          </div>
        ) : (
          <span className="px-4 text-center text-xs text-muted-foreground">
            Drag a Year card here or click a card to select
          </span>
        )}
      </div>
    </div>
  );
}
