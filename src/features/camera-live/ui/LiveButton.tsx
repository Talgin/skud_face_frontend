import { Video } from "lucide-react";
import { useState } from "react";
import { t } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { LiveView } from "./LiveView";

/** Opens the camera's live picture in a side panel; the player runs only while it is open. */
export function LiveButton({
  cameraId,
  name,
  disabled,
}: {
  cameraId: number;
  name: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        title={disabled ? t("Камера не запущена") : t("Смотреть")}
        onClick={() => setOpen(true)}
      >
        <Video className="mr-1 h-4 w-4" />
        {t("Смотреть")}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-3xl">
          <SheetHeader>
            <SheetTitle>{name}</SheetTitle>
            <SheetDescription>
              {t("Камера {id}, прямой эфир", { id: cameraId })}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4">{open && <LiveView cameraId={cameraId} />}</div>
        </SheetContent>
      </Sheet>
    </>
  );
}
