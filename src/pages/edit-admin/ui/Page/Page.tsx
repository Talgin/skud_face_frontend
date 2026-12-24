import { useParams } from "@tanstack/react-router";
import { useAdminQuery, useUpdateAdminMutation } from "@/entities/admins";
import {
  type AdminValues,
  accountErrorMessage,
  buildAdminUpdateBody,
  SubmitAdminForm,
} from "@/features/admin/submit";
import { t } from "@/shared/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { ServerError } from "@/shared/ui/server-error";
export function EditAdminPage() {
  const { id } = useParams({ strict: false });
  const [updateAdmin, { isSuccess, error }] = useUpdateAdminMutation();
  const { data: admin, isSuccess: isAdminSuccess } = useAdminQuery(
    parseInt(id ?? ""),
  );

  function onSubmit(values: AdminValues) {
    if (id) {
      updateAdmin({
        id: parseInt(id),
        newAdmin: buildAdminUpdateBody(values),
      });
    }
  }

  return (
    <div className="container flex justify-center pt-16">
      <Card className="xl:w-6/12 w-full">
        <CardHeader>
          <CardTitle>{t("Изменить админа")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isAdminSuccess && (
            <SubmitAdminForm
              onSubmit={onSubmit}
              isSuccess={isSuccess}
              defaultValues={
                admin &&
                ({
                  name: admin.name,
                  surname: admin.surname,
                  cardId: admin.cardId,
                  role: admin.role,
                  isActive: admin.isActive,
                  // undefined lets the form ask for it when the account has none
                  organizationId: admin.organizationId ?? undefined,
                  username: "",
                  password: "",
                } as AdminValues)
              }
              isEditing={true}
            />
          )}
          <ServerError error={accountErrorMessage(error)} />
        </CardContent>
      </Card>
    </div>
  );
}
