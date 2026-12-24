import { useParams } from "@tanstack/react-router";
import { format } from "date-fns";
import { useCan } from "@/entities/role";
import {
  personErrorMessage,
  useUpdateUserMutation,
  useUserQuery,
} from "@/entities/user";
import { SubmitUserForm, type UserValues } from "@/features/user/submit";
import { t } from "@/shared/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { ServerError } from "@/shared/ui/server-error";
export function EditUserPage() {
  const { id } = useParams({ strict: false });
  const userId = parseInt(id ?? "");
  const chooseOrganization = useCan().canAny("org.view");
  const {
    data: user,
    isSuccess: isUserSuccess,
    error: loadError,
  } = useUserQuery(userId);
  const [updateUser, { isSuccess, error }] = useUpdateUserMutation();

  function onSubmit(values: UserValues) {
    const formData = new FormData();

    formData.append("photo", values.photo?.[0] || "");

    if (userId) {
      updateUser({
        id: userId,
        newUser: {
          queryParams: {
            name: values.name,
            surname: values.surname,
            card_id: values.cardId,
            gender: values.gender ?? undefined,
            birth_date: values.birthDate
              ? format(values.birthDate, "yyyy-MM-dd")
              : undefined,
            // "" clears the field on the server
            department: values.department?.trim() ?? "",
            position: values.position?.trim() ?? "",
            // 0 takes the person out of their organization, left out it stays as it is
            organization_id: chooseOrganization
              ? (values.organizationId ?? 0)
              : undefined,
          },
          body: formData,
        },
      });
    }
  }

  return (
    <div className="container flex justify-center pt-16">
      <Card className="xl:w-6/12 w-full">
        <CardHeader>
          <CardTitle>{t("Изменить данные человека")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isUserSuccess && (
            <SubmitUserForm
              onSubmit={onSubmit}
              isSuccess={isSuccess}
              defaultValues={user}
              isEditing={true}
            />
          )}
          <ServerError error={personErrorMessage(error ?? loadError)} />
        </CardContent>
      </Card>
    </div>
  );
}
