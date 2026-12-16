import Hls from "hls.js";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { t } from "@/shared/i18n";
import { useAppSelector } from "@/shared/model";

// Live picture of a camera from the live gateway (mediamtx in front of NVIDIA VIOS).
// WebRTC first: lowest delay, but its media needs a direct path to the server (office LAN or VPN).
// If it does not connect within WEBRTC_WAIT_MS (e.g. through the public domain), low-latency HLS
// over HTTPS takes over. Both send the SKUD token as the password of HTTP Basic auth (mediamtx 1.9
// forwards Basic credentials, not Bearer tokens, to its auth hook); the gateway checks it with trt-chat.
const WHEP = (id: number) => `/live/cam${id}/whep`;
const HLS_URL = (id: number) => `/live-hls/cam${id}/index.m3u8`;
const WEBRTC_WAIT_MS = 6000;
const basicAuth = (token: string) => `Basic ${btoa(`skud:${token}`)}`;

type Mode = "connecting" | "webrtc" | "hls" | "error";

function waitIceGathering(pc: RTCPeerConnection, ms: number): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      pc.removeEventListener("icegatheringstatechange", check);
      resolve();
    };
    const check = () => pc.iceGatheringState === "complete" && done();
    pc.addEventListener("icegatheringstatechange", check);
    setTimeout(done, ms);
  });
}

async function startWebRtc(
  cameraId: number,
  token: string,
  video: HTMLVideoElement,
): Promise<{ pc: RTCPeerConnection; session: string | null }> {
  const pc = new RTCPeerConnection({ iceServers: [] });
  pc.addTransceiver("video", { direction: "recvonly" });
  pc.ontrack = (e) => {
    video.srcObject = e.streams[0] ?? new MediaStream([e.track]);
  };
  try {
    await pc.setLocalDescription(await pc.createOffer());
    await waitIceGathering(pc, 1500);
    const r = await fetch(WHEP(cameraId), {
      method: "POST",
      headers: {
        "Content-Type": "application/sdp",
        Authorization: basicAuth(token),
      },
      body: pc.localDescription?.sdp ?? "",
    });
    if (r.status !== 201) throw new Error(`WHEP ${r.status}`);
    await pc.setRemoteDescription({ type: "answer", sdp: await r.text() });
    const loc = r.headers.get("Location");
    const session = loc
      ? loc.startsWith("/live/")
        ? loc
        : `/live${loc.startsWith("/") ? "" : "/"}${loc}`
      : null;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("WebRTC timeout")),
        WEBRTC_WAIT_MS,
      );
      const check = () => {
        if (pc.connectionState === "connected") {
          clearTimeout(timer);
          resolve();
        } else if (pc.connectionState === "failed") {
          clearTimeout(timer);
          reject(new Error("WebRTC failed"));
        }
      };
      pc.addEventListener("connectionstatechange", check);
      check();
    });
    return { pc, session };
  } catch (e) {
    pc.close();
    throw e;
  }
}

export function LiveView({ cameraId }: { cameraId: number }) {
  const token = useAppSelector((s) => s.session.accessToken);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<Mode>("connecting");

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !token) return;
    const auth = token;
    let stopped = false;
    let pc: RTCPeerConnection | null = null;
    let session: string | null = null;
    let hls: Hls | null = null;
    setMode("connecting");

    function startHls(v: HTMLVideoElement) {
      v.srcObject = null;
      if (Hls.isSupported()) {
        hls = new Hls({
          lowLatencyMode: true,
          xhrSetup: (xhr, url) => {
            xhr.open("GET", url, true);
            xhr.setRequestHeader("Authorization", basicAuth(auth));
          },
        });
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal && !stopped) setMode("error");
        });
        hls.loadSource(HLS_URL(cameraId));
        hls.attachMedia(v);
        setMode("hls");
      } else if (v.canPlayType("application/vnd.apple.mpegurl")) {
        v.src = `${HLS_URL(cameraId)}?token=${encodeURIComponent(auth)}`;
        setMode("hls");
      } else {
        setMode("error");
      }
    }

    startWebRtc(cameraId, token, video)
      .then((r) => {
        if (stopped) {
          r.pc.close();
          return;
        }
        pc = r.pc;
        session = r.session;
        setMode("webrtc");
        pc.addEventListener("connectionstatechange", () => {
          if (!stopped && pc?.connectionState === "failed") setMode("error");
        });
      })
      .catch(() => {
        if (!stopped) startHls(video);
      });

    return () => {
      stopped = true;
      pc?.close();
      hls?.destroy();
      if (session) {
        fetch(session, {
          method: "DELETE",
          headers: { Authorization: basicAuth(token) },
        }).catch(() => undefined);
      }
      video.srcObject = null;
      video.removeAttribute("src");
    };
  }, [cameraId, token]);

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
