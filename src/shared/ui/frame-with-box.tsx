import { useState } from "react";
import { mediaUrl } from "@/shared/lib";
import { boxPercent, type FrameBox } from "@/shared/lib/frameBox";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { EvidenceImage } from "@/shared/ui/evidence-image";

const TONES = {
  bad: "border-mark-bad",
  good: "border-mark-good",
  neutral: "border-mark-neutral",
} as const;

/**
 * A full frame with the detected object outlined, so it is clear which person / face / plate the crop
 * is. The box is in the frame's own pixels and is placed as a percentage of the image's natural size,
 * so it stays right at any display size. Expired images show the usual placeholder.
 */
export function FrameWithBox({
  url,
  alt,
  box,
  tone = "neutral",
  className,
  imgClassName,
  placeholderClassName,
}: {
  url: string | null | undefined;
  alt: string;
  box: FrameBox | null;
  tone?: keyof typeof TONES;
  className?: string;
  imgClassName?: string;
  placeholderClassName?: string;
}) {
  const src = mediaUrl(url);
  const [size, setSize] = useState<{
    src: string;
    w: number;
    h: number;
  } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  if (!src || failed === src) {
    return (
      <EvidenceImage url={null} alt={alt} className={placeholderClassName} />
    );
  }
  const pos = size?.src === src ? boxPercent(box, size.w, size.h) : null;
  return (
    <div
      className={cn("relative inline-block max-w-full align-top", className)}
    >
      <img
        src={src}
        alt={alt}
        className={cn("block h-auto max-w-full", imgClassName)}
        onLoad={(e) =>
          setSize({
            src,
            w: e.currentTarget.naturalWidth,
            h: e.currentTarget.naturalHeight,
          })
        }
        onError={() => setFailed(src)}
      />
      {pos && (
        <div
          data-testid="frame-box"
          aria-hidden
          className={cn(
            "pointer-events-none absolute rounded-sm border-2 shadow-[0_0_0_1px_rgba(0,0,0,0.6)]",
            TONES[tone],
          )}
          style={{
            left: `${pos.left}%`,
            top: `${pos.top}%`,
            width: `${pos.width}%`,
            height: `${pos.height}%`,
          }}
        />
      )}
    </div>
  );
}
