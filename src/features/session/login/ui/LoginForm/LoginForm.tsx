import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UserRoundX } from "lucide-react";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { useLoginMutation } from "@/entities/session";
import { loginThunk, SWITCHED_OFF } from "@/features/session/login";
import { t } from "@/shared/i18n";
import { useAppDispatch } from "@/shared/model";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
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
import { PasswordInput } from "@/shared/ui/password-input";
import {
  type LoginFormSchema,
  loginFormSchema,
} from "../../model/loginFormSchema";

type Props = {
  onComplete?: () => void;
};

export function LoginForm(props: Props) {
  const dispatch = useAppDispatch();
  const [_login, { isLoading }] = useLoginMutation();
  const [switchedOff, setSwitchedOff] = useState(false);
  const form = useForm<LoginFormSchema>({
    resolver: zodResolver(loginFormSchema),
  });

  const onSubmitHandler = useCallback(
    ({ username, password }: LoginFormSchema) => {
      setSwitchedOff(false);
      dispatch(loginThunk({ username, password }))
        .unwrap()
        .then(() => props.onComplete?.())
        .catch((error) => {
          // nothing is wrong with what was typed, so the fields stay as they are
          if (error.code === SWITCHED_OFF) {
            setSwitchedOff(true);
            return;
          }
          form.setError("username", { type: "server", message: "" });
          form.setError("password", { type: "server", message: error.message });
        });
    },
    [dispatch, form.setError, props.onComplete],
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmitHandler)} className="space-y-8">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Электронная почта")}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder={t("Введите электронную почту")}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Пароль")}</FormLabel>
              <FormControl>
                <PasswordInput placeholder={t("Введите пароль")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {switchedOff && (
          <Alert>
            <UserRoundX className="h-4 w-4" />
            <AlertTitle>{t("Учётная запись отключена")}</AlertTitle>
            <AlertDescription>
              {t(
                "Пароль верный, но вход для этой учётной записи закрыт. Обратитесь к администратору вашей организации.",
              )}
            </AlertDescription>
          </Alert>
        )}
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="animate-spin" />
          ) : (
            <span>{t("Войти")}</span>
          )}
        </Button>
      </form>
    </Form>
  );
}
