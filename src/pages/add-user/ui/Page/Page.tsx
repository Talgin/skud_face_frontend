import { format } from "date-fns";
import { personErrorMessage, useCreateUserMutation } from "@/entities/user";
import { type CreateValues, SubmitUserForm } from "@/features/user/submit";
import { t } from "@/shared/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { ServerError } from "@/shared/ui/server-error";
export function AddUserPage() {
  const [createUser, { isSuccess, error }] = useCreateUserMutation();

  function onSubmit(values: CreateValues) {
    const formData = new FormData();

    formData.append("photo", values.photo[0]);

    // optional fields are left out when empty
    createUser({
      queryParams: {
        name: values.name,
        surname: values.surname,
        card_id: values.cardId,
        gender: values.gender ?? undefined,
        birth_date: values.birthDate
          ? format(values.birthDate, "yyyy-MM-dd")
          : undefined,
        department: values.department?.trim() || undefined,
        position: values.position?.trim() || undefined,
        organization_id: values.organizationId ?? undefined,
      },
      body: formData,
    });
  }

  return (
    <div className="container flex justify-center pt-16">
      <Card className="xl:w-6/12 w-full">
        <CardHeader>
          <CardTitle>{t("Добавить человека в базу лиц")}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* TODO: пофиксить */
          /* @ts-ignore */}
          <SubmitUserForm onSubmit={onSubmit} isSuccess={isSuccess} />
          <ServerError error={personErrorMessage(error)} />
        </CardContent>
      </Card>
    </div>
  );
}
