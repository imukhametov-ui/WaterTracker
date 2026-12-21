
import { z } from "zod";

const amountSchema = z
  .number()
  .int("Amount must be an integer")
  .min(1, "Amount must be greater than zero")
  .max(5000, "Amount must not exceed 5000 ml");

const consumedAtSchema = z.iso
  .datetime({ offset: true })
  .refine(
    (value) => Number.isFinite(Date.parse(value)),
    "Invalid consumption time"
  )
  .refine(
    (value) => Date.parse(value) <= Date.now(),
    "Consumption time cannot be in the future"
  );

export const createWaterRecordSchema = z.strictObject({
  amount: amountSchema,
  consumedAt: consumedAtSchema.optional(),
});

export const updateWaterRecordSchema = z
  .strictObject({
    amount: amountSchema.optional(),
    consumedAt: consumedAtSchema.optional(),
  })
  .refine(
    (data) =>
      data.amount !== undefined ||
      data.consumedAt !== undefined,
    "At least one field must be provided"
  );
