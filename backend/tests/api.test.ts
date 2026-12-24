import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt, { type JwtPayload } from "jsonwebtoken";
import sharp from "sharp";
import { Prisma } from "../src/generated/prisma/client.js";
import app from "../src/app.js";

const { db, passwords, cloud, fakeEnv } = vi.hoisted(() => ({
  db: {
    user: { create: vi.fn(), findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    waterRecord: { create: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), findFirst: vi.fn(), deleteMany: vi.fn(), aggregate: vi.fn() },
    refreshSession: { create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  },
  passwords: { hash: vi.fn(), compare: vi.fn() },
  cloud: { upload_stream: vi.fn(), destroy: vi.fn() },
  fakeEnv: { NODE_ENV: "test", CLIENT_URL: "http://localhost:5173", PORT: 3000, JWT_SECRET: "isolated-api-test-access-key", JWT_REFRESH_SECRET: "isolated-api-test-refresh-key" },
}));
vi.mock("../src/config/prisma.js", () => ({ prisma: db }));
vi.mock("../src/config/env.js", () => ({ env: fakeEnv }));
vi.mock("bcrypt", () => ({ default: passwords }));
vi.mock("../src/config/cloudinary.js", () => ({ cloudinary: { uploader: cloud } }));

const userId = "qa-user-id";
const profile = { id: userId, email: "qa@example.com", name: "QA User", gender: null, dailyNorm: 2000, avatarUrl: null };
const loginBody = { email: profile.email, password: "Password123!" };
const passwordBody = { currentPassword: "Password123!", newPassword: "NewPassword123!", confirmPassword: "NewPassword123!" };
const auth = "/api/auth";
const users = "/api/users";
const water = "/api/water-records";
const origin = () => fakeEnv.CLIENT_URL;
const access = () => jwt.sign({ userId, sessionId: "qa-session", tokenType: "access" }, fakeEnv.JWT_SECRET, { expiresIn: 900 });
const authorized = (req: request.Test) => req.set("Origin", origin()).set("Authorization", "Bearer " + access());
const mut = (req: request.Test) => req.set("Origin", origin());
const prismaError = (code: string) => new Prisma.PrismaClientKnownRequestError("Test error", { code, clientVersion: "test" });
const record = { id: "record-1", userId, amount: 250, consumedAt: "2025-01-01T12:00:00.000Z" };

function cookie(response: request.Response) {
  const raw = response.headers["set-cookie"] as unknown as string[] | undefined;
  const found = raw?.find(s => s.startsWith("watertracker_refresh_token="));
  expect(found).toBeDefined();
  return found!;
}
function tokenFromCookie(value: string) {
  return value.split(";")[0].slice("watertracker_refresh_token=".length);
}
async function png() {
  return sharp({ create: { width: 8, height: 8, channels: 3, background: "#3377cc" } }).png().toBuffer();
}

beforeEach(() => {
  vi.resetAllMocks();
  fakeEnv.NODE_ENV = "test";
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.refreshSession.findFirst.mockResolvedValue({ id: "qa-session" });
  db.refreshSession.create.mockResolvedValue({});
  db.refreshSession.updateMany.mockResolvedValue({ count: 1 });
  db.refreshSession.deleteMany.mockResolvedValue({ count: 1 });
  db.user.create.mockResolvedValue(profile);
  db.user.findUnique.mockResolvedValue(profile);
  db.user.update.mockResolvedValue(profile);
  passwords.hash.mockResolvedValue("hashed-password-test");
  passwords.compare.mockResolvedValue(true);
  cloud.destroy.mockResolvedValue({ result: "ok" });
  cloud.upload_stream.mockImplementation((_options, cb) => ({
    end: () => cb(null, { secure_url: "https://example.com/new.webp", public_id: "new-avatar" }),
  }));
});
afterEach(() => vi.restoreAllMocks());

describe("HTTP authentication and Origin", () => {
  it("registers and hashes password; does not expose password hash", async () => {
    const res = await mut(request(app).post(auth + "/register")).send({ ...loginBody, name: "QA User" });
    expect(res.status).toBe(201);
    expect(res.body.user).toEqual(profile);
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(passwords.hash).toHaveBeenCalledWith(loginBody.password, 12);
    expect(db.user.create.mock.calls[0][0].data).toEqual({ name: "QA User", email: profile.email, passwordHash: "hashed-password-test" });
  });
  it("rejects invalid registration, duplicate and unexpected DB failure", async () => {
    expect((await mut(request(app).post(auth + "/register")).send({})).status).toBe(400);
    expect(db.user.create).not.toHaveBeenCalled();
    db.user.create.mockRejectedValueOnce(prismaError("P2002"));
    expect((await mut(request(app).post(auth + "/register")).send({ ...loginBody, name: profile.name })).status).toBe(409);
    db.user.create.mockRejectedValueOnce(new Error("DB failure"));
    expect((await mut(request(app).post(auth + "/register")).send({ ...loginBody, name: profile.name })).status).toBe(500);
  });
  it("rejects invalid credentials and unknown users", async () => {
    expect((await mut(request(app).post(auth + "/login")).send({})).status).toBe(400);
    db.user.findUnique.mockResolvedValueOnce(null);
    expect((await mut(request(app).post(auth + "/login")).send(loginBody)).status).toBe(401);
    db.user.findUnique.mockResolvedValueOnce({ ...profile, passwordHash: "hash" });
    passwords.compare.mockResolvedValueOnce(false);
    expect((await mut(request(app).post(auth + "/login")).send(loginBody)).status).toBe(401);
    expect(db.refreshSession.create).not.toHaveBeenCalled();
  });
  it("returns access token and restricted HttpOnly cookie; refreshes and logs out", async () => {
    db.user.findUnique.mockResolvedValueOnce({ ...profile, passwordHash: "hash" });
    const login = await mut(request(app).post(auth + "/login")).send(loginBody);
    expect(login.status).toBe(200);
    expect(login.body.user).toEqual(profile);
    expect(login.body).not.toHaveProperty("refreshToken");
    expect(login.headers["cache-control"]).toBe("no-store");
    const refreshCookie = cookie(login);
    expect(refreshCookie).toMatch(/HttpOnly/i);
    expect(refreshCookie).toMatch(/Path=\/api\/auth/i);
    expect(refreshCookie).toMatch(/SameSite=Lax/i);
    const original = tokenFromCookie(refreshCookie);
    const signed = jwt.decode(original) as JwtPayload;
    expect((await request(app).get(auth + "/me").set("Authorization", "Bearer " + login.body.accessToken)).status).toBe(200);
    expect((await mut(request(app).post(auth + "/refresh"))).status).toBe(401);
    expect((await mut(request(app).post(auth + "/refresh")).set("Cookie", "watertracker_refresh_token=invalid")).status).toBe(401);
    db.refreshSession.findFirst.mockResolvedValueOnce({ id: signed.sessionId, userId, expiresAt: new Date(signed.exp! * 1000) });
    const refreshed = await mut(request(app).post(auth + "/refresh")).set("Cookie", "watertracker_refresh_token=" + original);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).not.toBe(login.body.accessToken);
    expect(tokenFromCookie(cookie(refreshed))).not.toBe(original);
    expect(refreshed.headers["cache-control"]).toBe("no-store");
    const logout = await authorized(request(app).post(auth + "/logout")).set("Cookie", cookie(refreshed).split(";")[0]);
    expect(logout.status).toBe(200);
    expect(cookie(logout)).toMatch(/^watertracker_refresh_token=;/);
    expect(db.refreshSession.deleteMany).toHaveBeenCalledTimes(2);
    expect((await mut(request(app).post(auth + "/logout"))).status).toBe(200);
  });
  it("denies missing, wrong-scheme, invalid, and revoked authorization", async () => {
    for (const header of [undefined, "Basic test", "Bearer broken"]) {
      let q = request(app).get(auth + "/me");
      if (header) q = q.set("Authorization", header);
      expect((await q).status).toBe(401);
    }
    db.refreshSession.findFirst.mockResolvedValueOnce(null);
    const res = await authorized(request(app).get(auth + "/me"));
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/revoked/);
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });
  it("rejects state-changing requests with missing or foreign Origin", async () => {
    expect((await request(app).post(auth + "/logout")).status).toBe(403);
    expect((await request(app).post(auth + "/logout").set("Origin", "https://example.invalid")).status).toBe(403);
    expect((await request(app).get("/api/health")).status).toBe(200);
    expect((await request(app).head("/api/health")).status).toBe(200);
    expect((await request(app).options(auth + "/login").set("Origin", origin()).set("Access-Control-Request-Method", "POST")).status).toBe(204);
  });
  it("handles malformed JSON and hides internal errors in test mode", async () => {
    const res = await mut(request(app).post(auth + "/register")).set("Content-Type", "application/json").send("{ broken");
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid JSON in request body");
    db.refreshSession.findFirst.mockRejectedValueOnce(new Error("private DB detail"));
    const failed = await authorized(request(app).get(auth + "/me"));
    expect(failed.status).toBe(500);
    expect(failed.body).toEqual({ message: "Internal server error" });
  });
});

describe("HTTP user profile", () => {
  it("gets current profile and handles missing user", async () => {
    expect((await authorized(request(app).get(users + "/profile"))).body.user).toEqual(profile);
    db.user.findUnique.mockResolvedValueOnce(null);
    expect((await authorized(request(app).get(users + "/profile"))).status).toBe(401);
    expect(db.user.findUnique.mock.calls[0][0].where).toEqual({ id: userId });
  });
  it("updates profile and handles invalid input", async () => {
    expect((await authorized(request(app).patch(users + "/profile")).send({})).status).toBe(400);
    expect((await authorized(request(app).patch(users + "/profile")).send({ name: "New name" })).status).toBe(200);
    expect(db.user.update.mock.calls[0][0]).toMatchObject({ where: { id: userId }, data: { name: "New name" } });
  });
  it.each([["P2002", 409], ["P2025", 401], ["P9999", 500]] as const)("handles profile DB error %s", async (code, status) => {
    db.user.update.mockRejectedValueOnce(prismaError(code));
    expect((await authorized(request(app).patch(users + "/profile")).send({ name: "New name" })).status).toBe(status);
  });
  it("changes password with optimistic concurrency and validates input", async () => {
    expect((await authorized(request(app).patch(users + "/password")).send({})).status).toBe(400);
    db.user.findUnique.mockResolvedValueOnce(null);
    expect((await authorized(request(app).patch(users + "/password")).send(passwordBody)).status).toBe(401);
    db.user.findUnique.mockResolvedValue({ id: userId, passwordHash: "old-hash" });
    passwords.compare.mockResolvedValueOnce(false);
    expect((await authorized(request(app).patch(users + "/password")).send(passwordBody)).status).toBe(400);
    db.user.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    expect((await authorized(request(app).patch(users + "/password")).send(passwordBody)).status).toBe(409);
    expect((await authorized(request(app).patch(users + "/password")).send(passwordBody)).status).toBe(200);
    expect(db.user.updateMany).toHaveBeenLastCalledWith({ where: { id: userId, passwordHash: "old-hash" }, data: { passwordHash: "hashed-password-test" } });
  });
  it("updates daily norm with and without optional fields", async () => {
    expect((await authorized(request(app).patch(users + "/daily-norm")).send({ dailyNorm: 0 })).status).toBe(400);
    expect((await authorized(request(app).patch(users + "/daily-norm")).send({ dailyNorm: 2300 })).status).toBe(200);
    expect(db.user.update.mock.calls[0][0].data).toEqual({ dailyNorm: 2300 });
    expect((await authorized(request(app).patch(users + "/daily-norm")).send({ dailyNorm: 2500, weight: 70, activity: 2, gender: "male" })).status).toBe(200);
    expect(db.user.update.mock.calls[1][0].data).toEqual({ dailyNorm: 2500, weight: 70, activity: "2", gender: "male" });
  });
  it.each([["P2025", 401], ["P9999", 500]] as const)("handles daily norm DB error %s", async (code, status) => {
    db.user.update.mockRejectedValueOnce(prismaError(code));
    expect((await authorized(request(app).patch(users + "/daily-norm")).send({ dailyNorm: 2000 })).status).toBe(status);
  });
});

describe("HTTP water records", () => {
  it("creates default and explicit timestamps with authenticated owner", async () => {
    db.waterRecord.create.mockResolvedValue(record);
    expect((await authorized(request(app).post(water)).send({ amount: 0 })).status).toBe(400);
    expect((await authorized(request(app).post(water)).send({ amount: 250 })).status).toBe(201);
    expect(db.waterRecord.create.mock.calls[0][0].data).toMatchObject({ userId, amount: 250, consumedAt: expect.any(Date) });
    expect((await authorized(request(app).post(water)).send({ amount: 250, consumedAt: record.consumedAt })).status).toBe(201);
    expect(db.waterRecord.create.mock.calls[1][0].data.consumedAt).toEqual(new Date(record.consumedAt));
  });
  it("lists records with owner filter and stable descending sort", async () => {
    db.waterRecord.findMany.mockResolvedValue([record]);
    const res = await authorized(request(app).get(water));
    expect(res.status).toBe(200);
    expect(res.body.waterRecords).toEqual([record]);
    expect(db.waterRecord.findMany).toHaveBeenCalledWith({ where: { userId }, orderBy: [{ consumedAt: "desc" }, { createdAt: "desc" }] });
  });
  it("updates either field, rejects empty data and missing/foreign record", async () => {
    expect((await authorized(request(app).patch(water + "/record-1")).send({})).status).toBe(400);
    db.waterRecord.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValue({ count: 1 });
    expect((await authorized(request(app).patch(water + "/foreign")).send({ amount: 350 })).status).toBe(404);
    db.waterRecord.findFirst.mockResolvedValue({ ...record, amount: 350 });
    expect((await authorized(request(app).patch(water + "/record-1")).send({ amount: 350 })).status).toBe(200);
    expect(db.waterRecord.updateMany).toHaveBeenLastCalledWith({ where: { id: record.id, userId }, data: { amount: 350 } });
    expect((await authorized(request(app).patch(water + "/record-1")).send({ consumedAt: record.consumedAt })).status).toBe(200);
    expect(db.waterRecord.updateMany).toHaveBeenLastCalledWith({ where: { id: record.id, userId }, data: { consumedAt: new Date(record.consumedAt) } });
    expect(db.waterRecord.findFirst).toHaveBeenLastCalledWith({ where: { id: record.id, userId } });
  });
  it("deletes only owned record", async () => {
    db.waterRecord.deleteMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    expect((await authorized(request(app).delete(water + "/foreign"))).status).toBe(404);
    expect((await authorized(request(app).delete(water + "/record-1"))).status).toBe(200);
    expect(db.waterRecord.deleteMany).toHaveBeenLastCalledWith({ where: { id: record.id, userId } });
  });
  it("calculates UTC day boundaries and handles null sum", async () => {
    db.waterRecord.aggregate.mockResolvedValueOnce({ _sum: { amount: 750 } }).mockResolvedValueOnce({ _sum: { amount: null } });
    const res = await authorized(request(app).get(water + "/today"));
    expect(res.status).toBe(200);
    expect(res.body.totalAmount).toBe(750);
    const lower = new Date(res.body.date + "T00:00:00.000Z");
    expect(db.waterRecord.aggregate).toHaveBeenCalledWith({ where: { userId, consumedAt: { gte: lower, lt: new Date(lower.getTime() + 86400000) } }, _sum: { amount: true } });
    expect((await authorized(request(app).get(water + "/today"))).body.totalAmount).toBe(0);
  });
  it.each(["create", "findMany", "updateMany", "deleteMany", "aggregate"] as const)("propagates DB failure from %s", async (operation) => {
    db.waterRecord[operation].mockRejectedValueOnce(new Error("DB error"));
    const routes = {
      create: () => request(app).post(water).send({ amount: 250 }),
      findMany: () => request(app).get(water),
      updateMany: () => request(app).patch(water + "/record-1").send({ amount: 250 }),
      deleteMany: () => request(app).delete(water + "/record-1"),
      aggregate: () => request(app).get(water + "/today"),
    };
    expect((await authorized(routes[operation]())).status).toBe(500);
  });
});

describe("avatar upload via actual middleware and Sharp, mock Cloudinary", () => {
  const upload = async () => authorized(request(app).patch(users + "/avatar")).attach("avatar", await png(), { filename: "avatar.png", contentType: "image/png" });
  it("rejects missing, invalid MIME, large, extra, and corrupted uploads", async () => {
    expect((await authorized(request(app).patch(users + "/avatar"))).status).toBe(400);
    expect((await authorized(request(app).patch(users + "/avatar")).attach("avatar", Buffer.from("bad"), { filename: "bad.txt", contentType: "text/plain" })).status).toBe(400);
    expect((await authorized(request(app).patch(users + "/avatar")).attach("avatar", Buffer.alloc(5 * 1024 * 1024 + 1), { filename: "large.png", contentType: "image/png" })).status).toBe(400);
    expect((await authorized(request(app).patch(users + "/avatar")).attach("wrong", await png(), "avatar.png")).status).toBe(400);
    expect((await authorized(request(app).patch(users + "/avatar")).attach("avatar", Buffer.from("not an image"), { filename: "bad.png", contentType: "image/png" })).status).toBe(400);
    expect(cloud.upload_stream).not.toHaveBeenCalled();
  });
  it("uploads and cleans up previous avatar, without calling actual Cloudinary", async () => {
    db.user.findUnique.mockResolvedValueOnce({ id: userId, avatarPublicId: "old-avatar" });
    db.user.update.mockResolvedValueOnce({ ...profile, avatarUrl: "https://example.com/new.webp" });
    const r = await upload();
    expect(r.status).toBe(200);
    expect(r.body.user.avatarUrl).toBe("https://example.com/new.webp");
    expect(cloud.destroy).toHaveBeenCalledWith("old-avatar", { resource_type: "image", invalidate: true });
    expect(db.user.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: userId, avatarPublicId: "old-avatar" }, data: { avatarUrl: "https://example.com/new.webp", avatarPublicId: "new-avatar" } }));
  });
  it("handles absent user, cloud error, conflict, cleanup failure and uncertain DB outcome", async () => {
    db.user.findUnique.mockResolvedValueOnce(null);
    expect((await upload()).status).toBe(401);
    db.user.findUnique.mockResolvedValue({ id: userId, avatarPublicId: "old" });
    cloud.upload_stream.mockImplementationOnce((_opts, cb) => ({ end: () => cb(new Error("cloud error")) }));
    expect((await upload()).status).toBe(502);
    db.user.update.mockRejectedValueOnce(prismaError("P2025"));
    cloud.destroy.mockRejectedValueOnce(new Error("cleanup failure"));
    expect((await upload()).status).toBe(409);
    expect(cloud.destroy).toHaveBeenCalledWith("new-avatar", expect.anything());
    db.user.update.mockRejectedValueOnce(new Error("DB error"));
    expect((await upload()).status).toBe(500);
    db.user.update.mockRejectedValueOnce(new Error("DB error"));
    db.user.findUnique.mockResolvedValueOnce({ id: userId, avatarPublicId: "old" }).mockRejectedValueOnce(new Error("read error"));
    expect((await upload()).status).toBe(500);
  });
});
