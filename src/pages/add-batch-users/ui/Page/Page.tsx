import {
  AddBatchUsersParams,
  personErrorMessage,
  useBatchUsersMutation,
} from "@/entities/user";
import {
  type BatchUserValues,
  SubmitBatchUserForm,
} from "@/features/user/submit-batch";
import { t } from "@/shared/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { ServerError } from "@/shared/ui/server-error";
import { ImportResult } from "../ImportResult";

export function AddBatchUsersPage() {
  const [addBatchUsers, { data, isSuccess, error }] = useBatchUsersMutation();

  function onSubmit(values: BatchUserValues) {
    const formData = new FormData();

    if (values.excelFile?.[0]) {
      formData.append(AddBatchUsersParams.EXCEL_FILE, values.excelFile[0]);
    }

    if (values.photos && values.photos.length > 0) {
      Array.from(values.photos).forEach((photo) => {
        formData.append(AddBatchUsersParams.PHOTOS, photo);
      });
    }

    addBatchUsers({
      body: formData,
      organizationId: values.organizationId ?? undefined,
    });
  }

  return (
    <div className="container flex justify-center pt-16">
      <Card className="xl:w-6/12 w-full">
        <CardHeader>
          <CardTitle>{t("Импорт людей из Excel")}</CardTitle>
        </CardHeader>
        <CardContent>
          <SubmitBatchUserForm onSubmit={onSubmit} isSuccess={isSuccess} />
          <ServerError error={personErrorMessage(error)} />
          {data && <ImportResult failed={data.failed} />}
        </CardContent>
      </Card>
    </div>
  );
}
