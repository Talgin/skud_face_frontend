import { t } from "@/shared/i18n";
import { CAMERA_MODEL_LABELS, type CameraModelKey } from "./cameraModels";

// GET /camera/status: is each camera actually being analysed (backend asks trt-streamer, trt-ppe, trt-lpr)
export type CameraState =
  | "off"
  | "ok"
  | "starting"
  | "no_video"
  | "service_down"
  | "unknown";

export type CameraAnalyticsStatus = {
  model: string;
  state: Exclude<CameraState, "off">;
  fps?: number | null;
  last_frame_age_s?: number | null;
  error?: string | null;
};

export type CameraStatus = {
  camera_id: number;
  state: CameraState;
  analytics: CameraAnalyticsStatus[];
};

export type StatusTone = "good" | "wait" | "bad" | "muted";

const LOOK: Record<CameraState, { label: () => string; tone: StatusTone }> = {
  ok: { label: () => t("Работает"), tone: "good" },
  starting: { label: () => t("Запускается"), tone: "wait" },
  no_video: { label: () => t("Нет видео"), tone: "bad" },
  service_down: { label: () => t("Сервис не запущен"), tone: "bad" },
  unknown: { label: () => t("Неизвестно"), tone: "muted" },
  off: { label: () => t("Выключена"), tone: "muted" },
};

function ago(seconds: number): string {
  if (seconds < 90) return t("{n} с назад", { n: Math.round(seconds) });
  if (seconds < 5400)
    return t("{n} мин назад", { n: Math.round(seconds / 60) });
  return t("{n} ч назад", { n: Math.round(seconds / 3600) });
}

/** Label, colour and one line per analytic for the cameras table. */
export function describeCameraStatus(status: CameraStatus | undefined) {
  if (!status)
    return { label: "…", tone: "muted" as StatusTone, details: [] as string[] };
  const look = LOOK[status.state] ?? LOOK.unknown;
  const details = status.analytics.map((a) => {
    const name = CAMERA_MODEL_LABELS[a.model as CameraModelKey] ?? a.model;
    const parts = [(LOOK[a.state] ?? LOOK.unknown).label()];
    if (a.state === "ok" && a.fps)
      parts.push(t("{n} к/с", { n: Math.round(a.fps * 10) / 10 }));
    if (a.state !== "ok" && a.last_frame_age_s != null) {
      parts.push(t("последний кадр {when}", { when: ago(a.last_frame_age_s) }));
    }
    if (a.state !== "ok" && a.error) parts.push(a.error);
    return `${name}: ${parts.join(", ")}`;
  });
  return { label: look.label(), tone: look.tone, details };
}
