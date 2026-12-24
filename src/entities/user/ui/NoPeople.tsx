import { Link } from "@tanstack/react-router";
import { useCan } from "@/entities/role";
import { t } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

/** Instead of an empty list of people: why it can be empty, and what to do. */
export function NoPeople() {
  const { canAny } = useCan();
  return (
    <div className="space-y-3 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground sm:p-12">
      <p className="text-base font-medium text-foreground">
        {t("В базе лиц пока никого нет")}
      </p>
      {/* super admins see everybody, so for them the database really is empty */}
      {!canAny("org.view") && (
        <p className="mx-auto max-w-lg">
          {t(
            "Здесь видны только люди вашей организации. Если они должны быть в списке, попросите суперадминистратора проверить, к какой организации относятся они и ваша учётная запись.",
          )}
        </p>
      )}
      {canAny("user.create") && (
        <Button asChild variant="outline">
          <Link to="/faces/add">{t("Добавить человека")}</Link>
        </Button>
      )}
    </div>
  );
}
