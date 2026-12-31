import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { t } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

/** Whose face is being searched for: the photo, and then the face found in it. */
export function PhotoQuery({
  photo,
  face,
  noFace,
  onClear,
}: {
  photo: Blob;
  face: string | null;
  noFace: boolean;
  onClear: () => void;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(photo);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);
  const src = face ? `data:image/jpeg;base64,${face}` : url;
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
      {src && (
        <img
          src={src}
          alt={face ? t("Лицо, которое ищем") : t("Ваше фото")}
          className="h-16 w-16 shrink-0 rounded-lg bg-muted object-cover"
        />
      )}
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{t("Поиск по фото")}</p>
        {noFace ? (
          <p role="alert" className="text-warning-text">
            {t(
              "На фото не видно лица. Выберите фото, где лицо крупно и смотрит в камеру.",
            )}
          </p>
        ) : (
          <p className="text-muted-foreground">
            {face
              ? t(
                  "Ищем это лицо. Если на фото несколько лиц, берём самое чёткое.",
                )
              : t("Фото не сохраняется.")}
          </p>
        )}
      </div>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="ml-auto shrink-0"
        aria-label={t("Убрать фото")}
        onClick={onClear}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
