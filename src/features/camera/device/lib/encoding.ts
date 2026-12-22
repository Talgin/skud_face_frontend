import type {
  EncoderSettings,
  EncodingChange,
  StreamName,
} from "../model/types";

/** Resolutions offered in the picker; the camera's current one is added when it is not listed. */
export const RESOLUTIONS: ReadonlyArray<[number, number]> = [
  [3840, 2160],
  [2688, 1520],
  [2560, 1440],
  [2304, 1296],
  [1920, 1080],
  [1280, 960],
  [1280, 720],
  [704, 576],
  [640, 480],
  [352, 288],
];

export function resolutionKey(w: number | null, h: number | null): string {
  return w && h ? `${w}x${h}` : "";
}

export function parseResolution(key: string): [number, number] | null {
  const m = /^(\d+)x(\d+)$/.exec(key);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export function resolutionOptions(current: EncoderSettings | null): string[] {
  const keys = RESOLUTIONS.map(([w, h]) => resolutionKey(w, h));
  const cur = resolutionKey(current?.width ?? null, current?.height ?? null);
  return cur && !keys.includes(cur) ? [cur, ...keys] : keys;
}

const FIELDS: (keyof EncoderSettings)[] = [
  "codec",
  "profile",
  "fps",
  "bitrate_kbps",
  "bitrate_control",
  "gop",
];

/**
 * The PATCH body for what the user changed: only the fields that differ from what the camera reported,
 * so an untouched setting is never rewritten. Width and height always travel together (backend rule).
 * Returns null when nothing changed.
 */
export function encodingChange(
  stream: StreamName,
  before: EncoderSettings,
  after: EncoderSettings,
): EncodingChange | null {
  const change: EncodingChange = { stream };
  for (const f of FIELDS) {
    if (after[f] != null && after[f] !== before[f]) {
      (change as Record<string, unknown>)[f] = after[f];
    }
  }
  if (
    after.width != null &&
    after.height != null &&
    (after.width !== before.width || after.height !== before.height)
  ) {
    change.width = after.width;
    change.height = after.height;
  }
  return Object.keys(change).length > 1 ? change : null;
}

/** The camera's own address, taken from its stream URL, to prefill the device login. */
export function hostFromStreamUrl(url: string | undefined): string {
  if (!url) return "";
  try {
    return new URL(url.replace(/^rtsps?:/, "http:")).hostname;
  } catch {
    return "";
  }
}
