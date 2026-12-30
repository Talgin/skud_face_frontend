import { cn } from "@/shared/lib/shadcn-ui/utils";
import { useCameraStatusesQuery } from "../api/cameraApi";
import { describeCameraStatus, type StatusTone } from "../lib/cameraStatus";

const DOT: Record<StatusTone, string> = {
  good: "bg-success",
  wait: "bg-warning animate-pulse",
  bad: "bg-destructive",
  muted: "bg-muted-foreground/50",
};

/** Whether the camera is really being analysed; refreshed every 10 s (one request for the whole table). */
export function CameraStateCell({ cameraId }: { cameraId: number }) {
  const { data } = useCameraStatusesQuery(undefined, {
    pollingInterval: 10_000,
  });
  const status = data?.find((s) => s.camera_id === cameraId);
  const { label, tone, details } = describeCameraStatus(status);
  // the reason under the label for real problems; the hover shows every analytic
  const problem =
    tone === "bad"
      ? details.find((d) => !d.endsWith(label) || d.includes(","))
      : undefined;
  return (
    <div className="min-w-32 max-w-56" title={details.join("\n")}>
      <span className="inline-flex items-center gap-2 whitespace-nowrap">
        <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", DOT[tone])} />
        <span
          className={cn(tone === "bad" && "text-destructive-text font-medium")}
        >
          {label}
        </span>
      </span>
      {problem && (
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {problem}
        </p>
      )}
    </div>
  );
}
