import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { errorHandler } from "../src/middlewares/error.middleware.js";
import { verifyOrigin } from "../src/middlewares/origin.middleware.js";
import { createWaterRecord, getWaterRecords, getTodayWaterTotal, updateWaterRecord, deleteWaterRecord } from "../src/controllers/water-record.controller.js";

const env = vi.hoisted(() => ({ CLIENT_URL: "http://localhost:5173", NODE_ENV: "test" }));
vi.mock("../src/config/env.js", () => ({ env }));
vi.mock("../src/config/prisma.js", () => ({ prisma: { waterRecord: {} } }));

function response(userId?: string, headersSent = false) {
  const res = { locals: { userId }, headersSent, status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}
const req = (obj: object) => obj as Request;
const castRes = (obj: object) => obj as Response;

beforeEach(() => { env.NODE_ENV = "test"; vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

describe("defensive controller and middleware branches", () => {
  it.each([createWaterRecord, getWaterRecords, getTodayWaterTotal, updateWaterRecord, deleteWaterRecord])("rejects direct handler call without an authenticated user", async (handler) => {
    const res = response();
    const next = vi.fn();
    await handler(req({ body: { amount: 10 }, params: { id: "id" } }), castRes(res), next as NextFunction);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
  it.each([updateWaterRecord, deleteWaterRecord])("rejects non-string ID", async (handler) => {
    const res = response("user-1");
    const next = vi.fn();
    await handler(req({ body: { amount: 10 }, params: { id: ["bad"] } }), castRes(res), next as NextFunction);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
  it("passes on an error after headers have been sent", () => {
    const res = response(undefined, true);
    const next = vi.fn();
    const error = new Error("stream error");
    errorHandler(error, req({}), castRes(res), next as NextFunction);
    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
  });
  it("includes diagnostic details only in development", () => {
    env.NODE_ENV = "development";
    for (const [error, details] of [[new Error("test failure"), "test failure"], ["unknown", "Unknown error"]] as const) {
      const res = response();
      errorHandler(error, req({}), castRes(res), vi.fn());
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ message: "Internal server error", details });
    }
    env.NODE_ENV = "production";
    const res = response();
    errorHandler(new Error("secret"), req({}), castRes(res), vi.fn());
    expect(res.json).toHaveBeenCalledWith({ message: "Internal server error" });
  });
  it.each(["GET", "HEAD", "OPTIONS"])("permits safe method %s independently of Origin", (method) => {
    const res = response();
    const next = vi.fn();
    verifyOrigin(req({ method, get: vi.fn() }), castRes(res), next);
    expect(next).toHaveBeenCalledOnce();
  });
  it("checks Origin on mutating methods", () => {
    const good = response();
    const next = vi.fn();
    verifyOrigin(req({ method: "PATCH", get: () => env.CLIENT_URL }), castRes(good), next);
    expect(next).toHaveBeenCalledOnce();
    const bad = response();
    verifyOrigin(req({ method: "PATCH", get: () => "https://example.invalid" }), castRes(bad), next);
    expect(bad.status).toHaveBeenCalledWith(403);
    expect(next).toHaveBeenCalledOnce();
  });
});
