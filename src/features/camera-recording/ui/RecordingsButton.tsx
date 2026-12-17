import { History } from "lucide-react";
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
import { RecordingsView } from "./RecordingsView";

/** Opens the camera's recordings in a side panel, next to «Смотреть» (live). */
export function RecordingsButton({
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
        title={disabled ? t("Камера не запущена") : t("Записи")}
        onClick={() => setOpen(true)}
      >
        <History className="mr-1 h-4 w-4" />
        {t("Записи")}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="w-full overflow-y-auto sm:max-w-3xl"
        >
          <SheetHeader>
            <SheetTitle>{name}</SheetTitle>
            <SheetDescription>
              {t("Камера {id}, записи за 7 дней", { id: cameraId })}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4">
            {open && <RecordingsView cameraId={cameraId} />}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
