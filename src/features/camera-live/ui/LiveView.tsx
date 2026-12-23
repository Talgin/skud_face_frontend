import { Loader2 } from "lucide-react";
import { useRef } from "react";
import { t } from "@/shared/i18n";
import { useLivePlayer } from "../lib/useLivePlayer";

export function LiveView({ cameraId }: { cameraId: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mode = useLivePlayer(videoRef, cameraId);

  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          autoPlay
          muted
          playsInline
          controls
        />
        {mode === "connecting" && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white/80">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("Подключение…")}
          </div>
        )}
        {mode === "error" && (
          <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white/80">
            {t("Не удалось показать камеру. Проверьте, что она запущена.")}
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {mode === "webrtc"
          ? t("Прямой эфир: WebRTC (минимальная задержка)")
          : mode === "hls"
            ? t("Прямой эфир: HLS (задержка несколько секунд)")
            : " "}
      </p>
    </div>
  );
}
