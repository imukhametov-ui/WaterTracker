import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { createHash } from "node:crypto";
import { createSession, refreshSession, revokeSession, verifyAccessToken } from "../src/services/token.service.js";

const { db, secret, refreshSecret } = vi.hoisted(() => ({
  db: { create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  secret: "test-only-access-secret-not-production",
  refreshSecret: "test-only-refresh-secret-not-production",
}));
vi.mock("../src/config/prisma.js", () => ({ prisma: { refreshSession: db } }));
vi.mock("../src/config/env.js", () => ({ env: { JWT_SECRET: secret, JWT_REFRESH_SECRET: refreshSecret } }));

const now = new Date("2026-01-15T12:00:00Z");
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const payload = (token: string) => jwt.decode(token) as JwtPayload;
const sign = (data: object, key = secret) => jwt.sign(data, key, { algorithm: "HS256" });

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  db.create.mockResolvedValue({});
  db.updateMany.mockResolvedValue({ count: 1 });
  db.deleteMany.mockResolvedValue({ count: 1 });
});
afterEach(() => vi.useRealTimers());

describe("token issuance and verification", () => {
  it("stores only the SHA-256 hash and issues JWTs with separate secrets and expiry", async () => {
    const session = await createSession("user-1");
    const a = payload(session.accessToken);
    const r = payload(session.refreshToken);
    expect(a.exp! - a.iat!).toBe(900);
    expect(r.exp! - r.iat!).toBe(604800);
    expect(session.expiresAt.getTime()).toBe(now.getTime() + 604800000);
    expect(a.tokenType).toBe("access");
    expect(r.tokenType).toBe("refresh");
    expect(a.sessionId).toBe(r.sessionId);
    expect(jwt.verify(session.refreshToken, refreshSecret)).toBeTruthy();
    expect(() => jwt.verify(session.refreshToken, secret)).toThrow();
    expect(db.create).toHaveBeenCalledWith({ data: {
      id: a.sessionId, userId: "user-1", tokenHash: hash(session.refreshToken), expiresAt: session.expiresAt,
    } });
    expect(verifyAccessToken(session.accessToken)).toEqual({ userId: "user-1", sessionId: a.sessionId, tokenType: "access" });
  });
  it("expires access token after 15 minutes", async () => {
    const session = await createSession("user-1");
    vi.setSystemTime(new Date(now.getTime() + 899000));
    expect(verifyAccessToken(session.accessToken)).not.toBeNull();
    vi.setSystemTime(new Date(now.getTime() + 900000));
    expect(verifyAccessToken(session.accessToken)).toBeNull();
  });
  it("rejects bad signatures, token types, malformed and incomplete claims", async () => {
    const valid = { userId: "u", sessionId: "s", tokenType: "access", exp: Math.floor(now.getTime()/1000)+60 };
    const invalidClaims = [
      { ...valid, userId: 5 }, { ...valid, userId: "" }, { ...valid, sessionId: 7 },
      { ...valid, sessionId: "" }, { userId: "u", sessionId: "s", tokenType: "access" },
      { ...valid, tokenType: "refresh" },
    ];
    for (const claims of invalidClaims) expect(verifyAccessToken(sign(claims))).toBeNull();
    expect(verifyAccessToken(jwt.sign("string payload", secret))).toBeNull();
    expect(verifyAccessToken(sign(valid, refreshSecret))).toBeNull();
    expect(verifyAccessToken(jwt.sign(valid, secret, { algorithm: "HS384" }))).toBeNull();
    expect(verifyAccessToken("invalid.jwt.token")).toBeNull();
  });
});

describe("refresh rotation and revocation", () => {
  it("rotates refresh hash, caps access expiry at original session expiry, rejects old token", async () => {
    const first = await createSession("user-1");
    const id = payload(first.refreshToken).sessionId;
    let stored = { id, userId: "user-1", tokenHash: hash(first.refreshToken), expiresAt: first.expiresAt };
    db.findFirst.mockImplementation(async ({ where }) => where.id === stored.id && where.userId === stored.userId && where.tokenHash === stored.tokenHash && stored.expiresAt > where.expiresAt.gt ? stored : null);
    db.updateMany.mockImplementation(async ({ where, data }) => {
      if (where.id !== stored.id || where.tokenHash !== stored.tokenHash) return { count: 0 };
      stored = { ...stored, ...data };
      return { count: 1 };
    });
    vi.setSystemTime(new Date(first.expiresAt.getTime()-60_000));
    const rotated = await refreshSession(first.refreshToken);
    expect(rotated).not.toBeNull();
    expect(rotated!.refreshToken).not.toBe(first.refreshToken);
    expect(rotated!.expiresAt).toEqual(first.expiresAt);
    expect(payload(rotated!.accessToken).exp).toBe(payload(first.refreshToken).exp);
    expect(stored.tokenHash).toBe(hash(rotated!.refreshToken));
    expect(db.updateMany).toHaveBeenCalledWith({
      where: { id, tokenHash: hash(first.refreshToken), expiresAt: { gt: new Date() } },
      data: { tokenHash: hash(rotated!.refreshToken) },
    });
    expect(await refreshSession(first.refreshToken)).toBeNull();
    vi.setSystemTime(first.expiresAt);
    expect(await refreshSession(rotated!.refreshToken)).toBeNull();
  });
  it("rejects missing DB session, bad token, wrong type and a lost rotation race", async () => {
    const first = await createSession("user-1");
    expect(await refreshSession("bad")).toBeNull();
    expect(await refreshSession(first.accessToken)).toBeNull();
    expect(db.findFirst).not.toHaveBeenCalled();
    db.findFirst.mockResolvedValueOnce(null);
    expect(await refreshSession(first.refreshToken)).toBeNull();
    db.findFirst.mockResolvedValueOnce({ id: payload(first.refreshToken).sessionId, userId: "user-1", expiresAt: first.expiresAt });
    db.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(await refreshSession(first.refreshToken)).toBeNull();
  });
  it("revokes sessions by either valid token, ignores invalid tokens", async () => {
    const session = await createSession("u");
    const where = { where: { id: payload(session.accessToken).sessionId, userId: "u" } };
    await revokeSession("invalid");
    expect(db.deleteMany).not.toHaveBeenCalled();
    await revokeSession(session.refreshToken);
    await revokeSession(session.accessToken, "access");
    expect(db.deleteMany).toHaveBeenCalledTimes(2);
    expect(db.deleteMany).toHaveBeenNthCalledWith(1, where);
    expect(db.deleteMany).toHaveBeenNthCalledWith(2, where);
  });
});
