import { z } from "zod";

export const genderSchema = z.union([
  z.literal("male"),
  z.literal("female"),
  z.literal("other"),
]);

export const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  surname: z.string(),
  cardId: z.string(),
  isActive: z.boolean(),
  // optional: not every organization records them
  gender: genderSchema.nullable(),
  birthDate: z.date().nullable(),
  department: z.string().nullable(),
  position: z.string().nullable(),
  photoPath: z.string(),
  facePhotoUrl: z.string().nullable(),
  // null: only super admins see this person
  organizationId: z.number().nullable(),
});

export const usersSchema = userSchema.array();
