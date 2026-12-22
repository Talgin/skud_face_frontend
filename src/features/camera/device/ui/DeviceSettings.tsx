import { ChevronDown, Cpu } from "lucide-react";
import { useState } from "react";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Button } from "@/shared/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { ServerError } from "@/shared/ui/server-error";
import {
  useCameraDeviceInfoQuery,
  useCameraDeviceQuery,
} from "../api/cameraDeviceApi";
import { hostFromStreamUrl } from "../lib/encoding";
import { DeviceLoginForm } from "./DeviceLoginForm";
import { EncodingEditor } from "./EncodingEditor";

type Props = {
  cameraId: number;
  /** The camera's stream URL, used to suggest the device address. */
  streamUrl?: string;
  defaultOpen?: boolean;
};

function DeviceInfoLine({ cameraId }: { cameraId: number }) {
  const { data, error, isFetching } = useCameraDeviceInfoQuery(cameraId);
  if (isFetching && !data)
    return (
      <p className="text-sm text-muted-foreground">
        {t("Подключаемся к камере...")}
      </p>
    );
  if (error) return <ServerError error={error} />;
  if (!data) return null;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-muted-foreground">{t("Модель:")}</dt>
      <dd>{data.model ?? "—"}</dd>
      <dt className="text-muted-foreground">{t("Серийный номер:")}</dt>
      <dd>{data.serial_number ?? "—"}</dd>
      <dt className="text-muted-foreground">{t("Прошивка:")}</dt>
      <dd className="break-all">{data.firmware ?? "—"}</dd>
    </dl>
  );
}

/**
 * "Device settings": the camera's hardware parameters, configured on the camera itself through the
 * backend (login, then video encoding). Closed by default so it costs nothing until opened.
 */
export function DeviceSettings({ cameraId, streamUrl, defaultOpen }: Props) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  const { data: device, isLoading } = useCameraDeviceQuery(cameraId, {
    skip: !open,
  });

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-md border">
      <CollapsibleTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="flex w-full justify-between px-4 py-6"
        >
          <span className="flex items-center gap-2">
            <Cpu className="h-4 w-4" />
            {t("Настройки устройства")}
          </span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-6 px-4 pb-4">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">{t("Загрузка...")}</p>
        ) : (
          <>
            <section className="space-y-3">
              <h3 className="font-medium">{t("Подключение к камере")}</h3>
              <DeviceLoginForm
                // remount when the saved login changes so the fields show it
                key={device ? `${device.host}:${device.http_port}:${device.username}` : "new"}
                cameraId={cameraId}
                device={device ?? null}
                suggestedHost={hostFromStreamUrl(streamUrl)}
              />
            </section>
            {device ? (
              <>
                <section className="space-y-3">
                  <h3 className="font-medium">{t("Устройство")}</h3>
                  <DeviceInfoLine cameraId={cameraId} />
                </section>
                <section className="space-y-3">
                  <h3 className="font-medium">{t("Видеокодирование")}</h3>
                  <EncodingEditor cameraId={cameraId} />
                </section>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t(
                  "Сохраните подключение, чтобы читать и менять настройки видео камеры.",
                )}
              </p>
            )}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
