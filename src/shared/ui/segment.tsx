import { cn } from "@/shared/lib/shadcn-ui/utils";

/** A few choices side by side, one of them on. */
export function Segment<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset
      aria-label={label}
      className="inline-flex flex-wrap rounded-lg bg-secondary p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-8 whitespace-nowrap rounded-md px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            value === o.value && "bg-card text-foreground shadow-sm",
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className="ml-1.5 text-xs font-normal tabular-nums opacity-80">
              {o.count}
            </span>
          )}
        </button>
      ))}
    </fieldset>
  );
}
