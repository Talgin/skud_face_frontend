/** A box on a full frame: [x1, y1, x2, y2] in the frame's own pixels (as the pipelines report it). */
export type FrameBox = [number, number, number, number];

/** Reads a box from event data: [x1, y1, x2, y2] (PPE, plates, journal faces) or {x, y, w, h} (live faces). */
export function toFrameBox(value: unknown): FrameBox | null {
  if (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((n) => typeof n === "number" && Number.isFinite(n))
  ) {
    const [x1, y1, x2, y2] = value as number[];
    return x2 > x1 && y2 > y1 ? [x1, y1, x2, y2] : null;
  }
  if (value && typeof value === "object") {
    const { x, y, w, h } = value as Record<string, unknown>;
    if (
      [x, y, w, h].every((n) => typeof n === "number" && Number.isFinite(n)) &&
      (w as number) > 0 &&
      (h as number) > 0
    ) {
      return [
        x as number,
        y as number,
        (x as number) + (w as number),
        (y as number) + (h as number),
      ];
    }
  }
  return null;
}

/** Position of the box over the image, in % of the frame (null when it does not fit the frame). */
export function boxPercent(
  box: FrameBox | null,
  frameWidth: number,
  frameHeight: number,
) {
  if (!box || frameWidth <= 0 || frameHeight <= 0) return null;
  const x1 = Math.max(0, box[0]);
  const y1 = Math.max(0, box[1]);
  const x2 = Math.min(frameWidth, box[2]);
  const y2 = Math.min(frameHeight, box[3]);
  if (x2 <= x1 || y2 <= y1) return null;
  return {
    left: (x1 / frameWidth) * 100,
    top: (y1 / frameHeight) * 100,
    width: ((x2 - x1) / frameWidth) * 100,
    height: ((y2 - y1) / frameHeight) * 100,
  };
}
