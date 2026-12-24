import { describe, expect, it } from "vitest";
import { passwordSchema, registerSchema, loginSchema } from "../src/validators/auth.validator.js";
import { updateProfileSchema, changePasswordSchema, updateDailyNormSchema } from "../src/validators/user.validator.js";
import { createWaterRecordSchema, updateWaterRecordSchema } from "../src/validators/water-record.validator.js";

describe("auth validation", () => {
  it("normalizes registration data", () => {
    expect(registerSchema.parse({ name: "  QA User  ", email: "QA@EXAMPLE.COM", password: "Password123!" }))
      .toEqual({ name: "QA User", email: "qa@example.com", password: "Password123!" });
  });
  it.each(["short", "a".repeat(65), "🙂".repeat(20)])("rejects invalid password %s", (password) => {
    expect(passwordSchema.safeParse(password).success).toBe(false);
  });
  it("accepts exact bcrypt byte limit and rejects multibyte overflow", () => {
    expect(passwordSchema.safeParse("é".repeat(36)).success).toBe(true);
    expect(passwordSchema.safeParse("é".repeat(37)).success).toBe(false);
  });
  it("validates email and login credentials", () => {
    expect(registerSchema.safeParse({ name: "Q", email: "bad", password: "Password123!" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "qa@example.com", password: "" }).success).toBe(false);
    expect(loginSchema.parse({ email: "QA@EXAMPLE.COM", password: "x" }).email).toBe("qa@example.com");
  });
});

describe("profile validation", () => {
  it("validates only permitted nonempty fields", () => {
    expect(updateProfileSchema.parse({ name: " QA ", gender: "male" })).toEqual({ name: "QA", gender: "male" });
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
    expect(updateProfileSchema.safeParse({ passwordHash: "bad" }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ gender: "invalid" }).success).toBe(false);
  });
  it("validates password confirmation and rejects identical password", () => {
    const data = { currentPassword: "OldPassword!", newPassword: "NewPassword!", confirmPassword: "NewPassword!" };
    expect(changePasswordSchema.safeParse(data).success).toBe(true);
    expect(changePasswordSchema.safeParse({ ...data, confirmPassword: "different" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ ...data, currentPassword: data.newPassword }).success).toBe(false);
  });
  it.each([0, -1, 2.5, 15001, "2000"])("rejects invalid daily norm %s", (dailyNorm) => {
    expect(updateDailyNormSchema.safeParse({ dailyNorm }).success).toBe(false);
  });
  it("accepts boundaries and checks optional parameters", () => {
    expect(updateDailyNormSchema.safeParse({ dailyNorm: 1, activity: 0 }).success).toBe(true);
    expect(updateDailyNormSchema.safeParse({ dailyNorm: 15000, activity: 24, weight: 70, gender: "female" }).success).toBe(true);
    expect(updateDailyNormSchema.safeParse({ dailyNorm: 2000, activity: 25 }).success).toBe(false);
    expect(updateDailyNormSchema.safeParse({ dailyNorm: 2000, weight: 0 }).success).toBe(false);
  });
});

describe("water record validation", () => {
  it.each([0, -1, 1.5, 5001, "250"])("rejects amount %s", (amount) => {
    expect(createWaterRecordSchema.safeParse({ amount }).success).toBe(false);
  });
  it("accepts allowed limits and defaults", () => {
    expect(createWaterRecordSchema.parse({ amount: 1 })).toEqual({ amount: 1 });
    expect(createWaterRecordSchema.safeParse({ amount: 5000 }).success).toBe(true);
  });
  it("checks ISO date, timezone and future date", () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(createWaterRecordSchema.safeParse({ amount: 250, consumedAt: past }).success).toBe(true);
    for (const consumedAt of ["junk", "2025-01-01T12:00:00", future]) {
      expect(createWaterRecordSchema.safeParse({ amount: 250, consumedAt }).success).toBe(false);
    }
  });
  it("supports edits to either field or both, rejects empty or extra fields", () => {
    const consumedAt = "2025-01-01T12:00:00.000Z";
    expect(updateWaterRecordSchema.safeParse({ amount: 200 }).success).toBe(true);
    expect(updateWaterRecordSchema.safeParse({ consumedAt }).success).toBe(true);
    expect(updateWaterRecordSchema.safeParse({ amount: 200, consumedAt }).success).toBe(true);
    expect(updateWaterRecordSchema.safeParse({}).success).toBe(false);
    expect(updateWaterRecordSchema.safeParse({ userId: "other" }).success).toBe(false);
  });
});
