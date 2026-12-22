import { useState } from "react";
import { t } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { PasswordInput } from "@/shared/ui/password-input";
import { ServerError } from "@/shared/ui/server-error";
import {
  useDeleteCameraDeviceMutation,
  useSaveCameraDeviceMutation,
} from "../api/cameraDeviceApi";
import type { CameraDevice } from "../model/types";

type Props = {
  cameraId: number;
  device: CameraDevice | null;
  /** Prefill for a new login: the host from the camera's stream URL. */
  suggestedHost: string;
};

/** The camera's own web login (not the stream URL), stored encrypted by the backend. */
export function DeviceLoginForm({ cameraId, device, suggestedHost }: Props) {
  const [host, setHost] = useState(device?.host ?? suggestedHost);
  const [port, setPort] = useState(String(device?.http_port ?? 80));
  const [username, setUsername] = useState(device?.username ?? "admin");
  const [password, setPassword] = useState("");
  const [save, saveState] = useSaveCameraDeviceMutation();
  const [remove, removeState] = useDeleteCameraDeviceMutation();

  const portNum = Number(port);
  const valid =
    host.trim() !== "" &&
    username.trim() !== "" &&
    Number.isInteger(portNum) &&
    portNum >= 1 &&
    portNum <= 65535 &&
    (device?.has_password || password !== "");

  function onSave() {
    save({
      id: cameraId,
      body: {
        vendor: "dahua",
        host: host.trim(),
        http_port: portNum,
        username: username.trim(),
        ...(password ? { password } : {}),
      },
    })
      .unwrap()
      .then(() => setPassword(""))
      .catch(() => {});
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <div className="space-y-2">
          <Label htmlFor="device-host">{t("Адрес камеры (IP):")}</Label>
          <Input
            id="device-host"
            value={host}
            onChange={(e) => setHost(e.target.value)}
            placeholder="192.168.1.100"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="device-port">{t("HTTP порт:")}</Label>
          <Input
            id="device-port"
            inputMode="numeric"
            value={port}
            onChange={(e) => setPort(e.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="device-username">{t("Логин камеры:")}</Label>
          <Input
            id="device-username"
            autoComplete="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="device-password">{t("Пароль камеры:")}</Label>
          <PasswordInput
            id="device-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              device?.has_password ? t("Сохранён — оставьте пустым") : ""
            }
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        {t(
          "Поддерживаются камеры Dahua. Пароль хранится в зашифрованном виде и не показывается.",
        )}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          onClick={onSave}
          disabled={!valid || saveState.isLoading}
        >
          {saveState.isLoading
            ? t("Сохраняем...")
            : t("Сохранить подключение")}
        </Button>
        {device && (
          <Button
            type="button"
            variant="outline"
            disabled={removeState.isLoading}
            onClick={() => remove(cameraId)}
          >
            {t("Удалить подключение")}
          </Button>
        )}
      </div>
      <ServerError error={saveState.error ?? removeState.error} />
    </div>
  );
}
