
import { z } from "zod";
import { passwordSchema } from "./auth.validator.js";

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.email().trim().toLowerCase().optional(),
    gender: z.enum(["male", "female"]).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one profile field must be provided"
  );

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .strict()
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must differ from current password",
      path: ["newPassword"],
    }
  );

export const updateDailyNormSchema = z
  .object({
    dailyNorm: z
      .number()
      .int()
      .positive()
      .max(15000, "Daily norm must not exceed 15000 ml"),
    gender: z.enum(["male", "female"]).optional(),
    weight: z.number().positive().optional(),
    activity: z.number().min(0).max(24).optional(),
  })
  .strict();

export type UpdateProfileInput = z.infer<
  typeof updateProfileSchema
>;

export type ChangePasswordInput = z.infer<
  typeof changePasswordSchema
>;

export type UpdateDailyNormInput = z.infer<
  typeof updateDailyNormSchema
>;
