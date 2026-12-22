import { useEffect, useState } from "react";
import { t } from "@/shared/i18n";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { ServerError } from "@/shared/ui/server-error";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";
import {
  useCameraEncodingQuery,
  useUpdateCameraEncodingMutation,
} from "../api/cameraDeviceApi";
import {
  encodingChange,
  parseResolution,
  resolutionKey,
  resolutionOptions,
} from "../lib/encoding";
import {
  BITRATE_CONTROLS,
  CODECS,
  type EncoderSettings,
  type EncodingChangeResult,
  PROFILES,
  type StreamName,
} from "../model/types";

const CODEC_LABELS: Record<string, string> = {
  h264: "H.264",
  h265: "H.265",
  mjpeg: "MJPEG",
};

function numOrNull(v: string): number | null {
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) ? n : null;
}

type ChoiceProps = {
  id: string;
  label: string;
  value: string | null;
  options: readonly string[];
  labels?: Record<string, string>;
  onChange: (v: string) => void;
  disabled?: boolean;
};

function Choice(p: ChoiceProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={p.id}>{p.label}</Label>
      <Select
        value={p.value ?? undefined}
        onValueChange={p.onChange}
        disabled={p.disabled}
      >
        <SelectTrigger id={p.id}>
          <SelectValue placeholder="—" />
        </SelectTrigger>
        <SelectContent>
          {p.options.map((o) => (
            <SelectItem key={o} value={o}>
              {p.labels?.[o] ?? o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type NumberProps = {
  id: string;
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
};

function NumberField(p: NumberProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={p.id}>{p.label}</Label>
      <Input
        id={p.id}
        inputMode="numeric"
        value={p.value ?? ""}
        onChange={(e) => p.onChange(numOrNull(e.target.value))}
      />
    </div>
  );
}

/** Video encoding of the camera's main and sub streams, read from and written to the camera. */
export function EncodingEditor({ cameraId }: { cameraId: number }) {
  const { data, error, isFetching, refetch } = useCameraEncodingQuery(cameraId);
  const [update, updateState] = useUpdateCameraEncodingMutation();
  const [stream, setStream] = useState<StreamName>("main");
  const [draft, setDraft] = useState<EncoderSettings | null>(null);
  const [result, setResult] = useState<EncodingChangeResult | null>(null);

  const current = data?.[stream] ?? null;
  useEffect(() => setDraft(current), [current]);

  if (isFetching && !data) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("Читаем настройки с камеры...")}
      </p>
    );
  }
  if (error) {
    return (
      <div className="space-y-2">
        <ServerError error={error} />
        <Button type="button" variant="outline" onClick={() => refetch()}>
          {t("Повторить")}
        </Button>
      </div>
    );
  }

  const change = current && draft ? encodingChange(stream, current, draft) : null;
  const set = (patch: Partial<EncoderSettings>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));
  const id = (f: string) => `enc-${stream}-${f}`;

  function onSave() {
    if (!change) return;
    setResult(null);
    update({ id: cameraId, change })
      .unwrap()
      .then(setResult)
      .catch(() => {});
  }

  return (
    <div className="space-y-4">
      <ToggleGroup
        type="single"
        variant="outline"
        value={stream}
        onValueChange={(v) => {
          if (v) {
            setStream(v as StreamName);
            setResult(null);
          }
        }}
        className="justify-start"
      >
        <ToggleGroupItem value="main">{t("Основной поток")}</ToggleGroupItem>
        <ToggleGroupItem value="sub">{t("Дополнительный поток")}</ToggleGroupItem>
      </ToggleGroup>

      {!draft ? (
        <p className="text-sm text-muted-foreground">
          {t("Камера не сообщила настройки этого потока.")}
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice
              id={id("codec")}
              label={t("Кодек:")}
              value={draft.codec}
              options={CODECS}
              labels={CODEC_LABELS}
              onChange={(v) => set({ codec: v as EncoderSettings["codec"] })}
            />
            <Choice
              id={id("profile")}
              label={t("Профиль:")}
              value={draft.profile}
              options={PROFILES}
              labels={{ baseline: "Baseline", main: "Main", high: "High" }}
              disabled={draft.codec === "mjpeg"}
              onChange={(v) =>
                set({ profile: v as EncoderSettings["profile"] })
              }
            />
            <Choice
              id={id("resolution")}
              label={t("Разрешение:")}
              value={resolutionKey(draft.width, draft.height) || null}
              options={resolutionOptions(current)}
              onChange={(v) => {
                const r = parseResolution(v);
                if (r) set({ width: r[0], height: r[1] });
              }}
            />
            <NumberField
              id={id("fps")}
              label={t("Кадров в секунду:")}
              value={draft.fps}
              onChange={(fps) => set({ fps })}
            />
            <NumberField
              id={id("bitrate")}
              label={t("Битрейт, кбит/с:")}
              value={draft.bitrate_kbps}
              onChange={(bitrate_kbps) => set({ bitrate_kbps })}
            />
            <Choice
              id={id("brc")}
              label={t("Режим битрейта:")}
              value={draft.bitrate_control}
              options={BITRATE_CONTROLS}
              labels={{
                cbr: t("Постоянный (CBR)"),
                vbr: t("Переменный (VBR)"),
              }}
              onChange={(v) =>
                set({ bitrate_control: v as EncoderSettings["bitrate_control"] })
              }
            />
            <NumberField
              id={id("gop")}
              label={t("Интервал опорных кадров (GOP):")}
              value={draft.gop}
              onChange={(gop) => set({ gop })}
            />
          </div>
          {stream === "main" && (
            <p className="text-sm text-muted-foreground">
              {t(
                "Распознавание работает по основному потоку. При смене кодека его конвейер перезапустится (около минуты без событий).",
              )}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={onSave}
              disabled={!change || updateState.isLoading}
            >
              {updateState.isLoading
                ? t("Применяем...")
                : t("Применить к камере")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!change || updateState.isLoading}
              onClick={() => setDraft(current)}
            >
              {t("Сбросить")}
            </Button>
          </div>
        </>
      )}
      <ServerError error={updateState.error} />
      {result && (
        <Alert aria-live="polite">
          <AlertDescription>
            {result.pipeline_restarted
              ? t("Настройки применены. Конвейер распознавания перезапускается.")
              : t("Настройки применены.")}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
