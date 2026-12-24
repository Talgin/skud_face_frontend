import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { OrganizationSelect } from "@/entities/organization";
import { useCan } from "@/entities/role";
import { t } from "@/shared/i18n";
import type { SubmitFormProps } from "@/shared/types";
import { Button } from "@/shared/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { batchUserFormSchema } from "../../model/batchUserFormSchema";
import type { BatchUserValues } from "../../model/types";

type Props = SubmitFormProps<BatchUserValues>;

export function SubmitBatchUserForm(props: Props) {
  const chooseOrganization = useCan().canAny("org.view");
  const form = useForm<BatchUserValues>({
    resolver: zodResolver(batchUserFormSchema),
  });

  const onSubmitHandler = useCallback(
    (values: BatchUserValues) => {
      props.onSubmit(values);
    },
    [props.onSubmit],
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmitHandler)} className="space-y-8">
        {chooseOrganization && (
          <FormField
            control={form.control}
            name="organizationId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Организация:")}</FormLabel>
                <OrganizationSelect
                  value={field.value ?? null}
                  onChange={field.onChange}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name="excelFile"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Excel файл:")}</FormLabel>
              <FormControl>
                {/* TODO: Проверить файл на корректность */}
                <Input
                  type="file"
                  accept=".xlsx"
                  onChange={(event) => {
                    field.onChange(event.target.files);
                  }}
                  name={field.name}
                  ref={field.ref}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="photos"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Фото:")}</FormLabel>
              <FormControl>
                {/* TODO: Проверить файл на корректность */}
                <Input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(event) => {
                    field.onChange(event.target.files);
                  }}
                  name={field.name}
                  ref={field.ref}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>
            {t(
              "Столбцы таблицы: name, surname, card_id — обязательные; gender (male / female / other), birth_date, department, position — по желанию.",
            )}
          </p>
          <p>{t("Фото называются по номеру карты, например 1234.jpg.")}</p>
        </div>
        <Button type="submit">{t("Создать")}</Button>
      </form>
    </Form>
  );
}
