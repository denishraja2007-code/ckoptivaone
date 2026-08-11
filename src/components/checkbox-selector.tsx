import { CheckCircle2 } from "lucide-react";

export function CheckboxGroup<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
  columns = "grid-cols-2 md:grid-cols-4",
  renderLabel,
}: {
  options: T[];
  value: T | null | undefined;
  onChange: (val: T) => void;
  disabled?: boolean;
  columns?: string;
  renderLabel?: (val: T) => React.ReactNode;
}) {
  return (
    <div className={`grid gap-3 ${columns} ${disabled ? "opacity-60 pointer-events-none" : ""}`}>
      {options.map((opt) => {
        const isChecked = value === opt;
        return (
          <button
            key={String(opt)}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt)}
            className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 hover:bg-muted/30 ${
              isChecked
                ? "border-primary bg-primary-soft text-primary font-semibold shadow-sm"
                : "border-border bg-card text-foreground"
            }`}
          >
            <div
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-all duration-150 ${
                isChecked
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-muted-foreground/30 bg-background"
              }`}
            >
              {isChecked && <CheckCircle2 className="h-3.5 w-3.5 stroke-[3]" />}
            </div>
            <span className="truncate text-xs sm:text-sm">
              {renderLabel ? renderLabel(opt) : String(opt)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
