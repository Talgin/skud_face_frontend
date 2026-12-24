import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "@tanstack/react-router";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { OrganizationSelect } from "@/entities/organization";
import { useCan } from "@/entities/role";
import type { User } from "@/entities/user/model/types";
import { dateLocale, t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import type { SubmitFormProps } from "@/shared/types";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { UserValues } from "../../model/types";
import { editUserFormSchema, userFormSchema } from "../../model/userFormSchema";

type Props = Omit<SubmitFormProps<UserValues>, "defaultValues"> & {
  defaultValues?: User;
};

export function SubmitUserForm(props: Props) {
  const router = useRouter();
  const chooseOrganization = useCan().canAny("org.view");
  const form = useForm<UserValues>({
    resolver: zodResolver(
      props.isEditing ? editUserFormSchema : userFormSchema,
    ),
    defaultValues: props.defaultValues,
  });
  const [filename, setFilename] = useState<string | undefined>(undefined);

  const onSubmitHandler = useCallback(
    (values: UserValues) => {
      props.onSubmit(values);
    },
    [props.onSubmit],
  );

  function onNavigate() {
    router.history.push("/faces");
  }

  return props.isSuccess ? (
    <div>
      <p>
        {props.isEditing
          ? t("Данные человека обновлены")
          : t("Человек добавлен в базу лиц")}
        !
      </p>
      <Button className="mt-4" onClick={onNavigate}>
        {t("Все люди в базе")}
      </Button>
    </div>
  ) : (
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
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Имя:")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="surname"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Фамилия:")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="cardId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Номер карты:")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="department"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Отдел:")}</FormLabel>
              <FormControl>
                <Input {...field} value={field.value ?? ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="position"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Должность:")}</FormLabel>
              <FormControl>
                <Input {...field} value={field.value ?? ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="gender"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Выберите пол:")}</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value ?? undefined}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t("Выберите пол:")} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="male">{t("Мужчина")}</SelectItem>
                  <SelectItem value="female">{t("Женщина")}</SelectItem>
                  <SelectItem value="other">{t("Другой")}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="birthDate"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>{t("Дата рождения:")}</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-[240px] pl-3 text-left font-normal",
                        !field.value && "text-muted-foreground",
                      )}
                    >
                      {field.value ? (
                        format(field.value, "PPP", {
                          locale: dateLocale(),
                        })
                      ) : (
                        <span>{t("Выберите дату")}</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ?? undefined}
                    onSelect={field.onChange}
                    locale={dateLocale()}
                    disabled={(date) =>
                      date > new Date() || date < new Date("1900-01-01")
                    }
                    captionLayout="dropdown"
                    fromYear={1912}
                    toYear={new Date().getFullYear()}
                  />
                </PopoverContent>
              </Popover>

              <FormMessage />
            </FormItem>
          )}
        />
        {props.isEditing && props.defaultValues?.facePhotoUrl ? (
          <img
            src={props.defaultValues.facePhotoUrl}
            alt={t("Фото")}
            className="h-32 w-32 rounded object-cover"
          />
        ) : null}
        <FormField
          control={form.control}
          name="photo"
          render={({ field }) => {
            return (
              <FormItem>
                <FormLabel>{t("Фото:")}</FormLabel>
                <FormControl>
                  <Input
                    type="file"
                    name="photo"
                    value={filename}
                    onChange={(e) => {
                      setFilename(e.target.value);
                      field.onChange(e.target.files);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            );
          }}
        />
        {props.isEditing ? (
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{t("Активировать:")}</FormLabel>
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}
        <p className="text-sm text-muted-foreground">
          {t("Обязательны имя, фамилия, номер карты и фото.")}
        </p>
        <Button type="submit">{t("Создать")}</Button>
      </form>
    </Form>
  );
}
