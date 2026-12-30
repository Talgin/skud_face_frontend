import { ScanFace } from "lucide-react";
import { cn } from "@/shared/lib/shadcn-ui/utils";

export const BRAND_NAME = "Nception";
export const BRAND_PRODUCT = "Monitoring";

interface BrandMarkProps {
  className?: string;
  iconClassName?: string;
}

/** Gradient logo tile used in the sidebar, login page and favicon. */
export function BrandMark({ className, iconClassName }: BrandMarkProps) {
  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-from to-brand-to text-white shadow-lg shadow-brand-from/25 ring-1 ring-white/10",
        className,
      )}
    >
      <ScanFace className={cn("h-5 w-5", iconClassName)} strokeWidth={2.2} />
    </span>
  );
}

interface BrandWordmarkProps {
  className?: string;
  product?: string;
}

export function BrandWordmark({
  className,
  product = BRAND_PRODUCT,
}: BrandWordmarkProps) {
  return (
    <span className={cn("flex flex-col leading-none", className)}>
      <span className="text-[15px] font-semibold tracking-tight text-foreground">
        {BRAND_NAME}
      </span>
      <span className="mt-1 text-2xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {product}
      </span>
    </span>
  );
}
