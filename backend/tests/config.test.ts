import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("dotenv/config", () => ({}));

const dummy = {
  DATABASE_URL: "postgresql://unused:unused@localhost:1/unused",
  JWT_SECRET: "test-access-key-not-used-in-production",
  JWT_REFRESH_SECRET: "test-refresh-key-not-used-in-production",
  CLIENT_URL: "http://localhost:5173",
  CLOUDINARY_CLOUD_NAME: "test",
  CLOUDINARY_API_KEY: "test",
  CLOUDINARY_API_SECRET: "test",
  NODE_ENV: "test",
  PORT: "3000",
};
beforeEach(() => {
  vi.resetModules();
  for (const [key, value] of Object.entries(dummy)) vi.stubEnv(key, value);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("configuration validation (no external services)", () => {
  it("reads and validates environment configuration", async () => {
    const { env } = await import("../src/config/env.js");
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe("test");
    expect(env.JWT_REFRESH_SECRET).toBe(dummy.JWT_REFRESH_SECRET);
  });
  it.each(["DATABASE_URL", "JWT_SECRET", "JWT_REFRESH_SECRET", "CLIENT_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"])("rejects missing variable %s", async (name) => {
    vi.stubEnv(name, "");
    await expect(import("../src/config/env.js")).rejects.toThrow("Missing required environment variable: " + name);
  });
  it.each(["0", "65536", "not-a-port", "2.5"])("rejects invalid port %s", async (port) => {
    vi.stubEnv("PORT", port);
    await expect(import("../src/config/env.js")).rejects.toThrow("Invalid PORT");
  });
  it("rejects unsupported NODE_ENV and defaults to development", async () => {
    vi.stubEnv("NODE_ENV", "bad");
    await expect(import("../src/config/env.js")).rejects.toThrow("Invalid NODE_ENV");
    vi.resetModules();
    vi.stubEnv("NODE_ENV", undefined);
    vi.stubEnv("PORT", undefined);
    const { env } = await import("../src/config/env.js");
    expect(env.NODE_ENV).toBe("development");
    expect(env.PORT).toBe(3000);
  });
  it.each(["test", "production"] as const)("configures cookie options for %s", async (mode) => {
    vi.stubEnv("NODE_ENV", mode);
    const { refreshCookieOptions, authCookieOptions } = await import("../src/config/auth-cookie.js");
    const production = mode === "production";
    expect(authCookieOptions).toMatchObject({ httpOnly: true, secure: production, sameSite: production ? "none" : "lax", path: "/" });
    expect(refreshCookieOptions).toMatchObject({ httpOnly: true, secure: production, sameSite: production ? "none" : "lax", path: "/api/auth" });
  });
});
