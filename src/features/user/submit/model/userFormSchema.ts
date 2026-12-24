import { z } from "zod";

import { genderSchema } from "@/entities/user/model/usersSchema";
import { t } from "@/shared/i18n";

const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

const fileSchema = z
  .any()
  .refine((file) => file, t("Загрузите фото"))
  .refine(
    (file) => file && !ACCEPTED_IMAGE_TYPES.includes(file.type),
    t("Неверный формат файла (допустимы: JPEG, PNG, WEBP)"),
  );

// Only name, surname, card number and photo are required: gender, birth date, department and
// position depend on the organization (a school, a factory, an office...).
export const userFormSchema = z.object({
  name: z.string({ required_error: t("Имя обязательно") }),
  surname: z.string({ required_error: t("Фамилия обязательна") }),
  cardId: z.string({ required_error: t("ID карты обязателен") }),
  gender: genderSchema.nullish(),
  birthDate: z.date().nullish(),
  department: z.string().nullish(),
  position: z.string().nullish(),
  organizationId: z.number().nullish(),
  photo: fileSchema,
});

export const editUserFormSchema = z.object({
  name: z.string().optional(),
  surname: z.string().optional(),
  cardId: z.string().optional(),
  isActive: z.boolean().default(false),
  gender: genderSchema.nullish(),
  birthDate: z.date().nullish(),
  department: z.string().nullish(),
  position: z.string().nullish(),
  organizationId: z.number().nullish(),
  photo: z.date().optional(),
});
