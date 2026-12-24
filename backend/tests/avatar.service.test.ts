import { beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { deleteUserAvatar, InvalidAvatarError, uploadUserAvatar } from "../src/services/avatar.service.js";

const cloud = vi.hoisted(() => ({ upload_stream: vi.fn(), destroy: vi.fn() }));
vi.mock("../src/config/cloudinary.js", () => ({ cloudinary: { uploader: cloud } }));

async function image(format: "png" | "gif" = "png") {
  return sharp({ create: { width: 12, height: 24, channels: 3, background: "#336699" } }).toFormat(format).toBuffer();
}
beforeEach(() => vi.resetAllMocks());

describe("avatar service", () => {
  it("optimizes an image to 256x256 WebP and sends safe upload settings", async () => {
    let uploaded: Buffer | undefined;
    cloud.upload_stream.mockImplementation((_options, callback) => ({
      end: (buffer: Buffer) => {
        uploaded = buffer;
        callback(null, { secure_url: "https://example.com/avatar.webp", public_id: "test-id" });
      },
    }));
    expect(await uploadUserAvatar(await image(), "qa-user")).toEqual({ avatarUrl: "https://example.com/avatar.webp", publicId: "test-id" });
    expect(cloud.upload_stream).toHaveBeenCalledWith(expect.objectContaining({
      folder: "watertracker/avatars", public_id: expect.stringMatching(/^qa-user-/), resource_type: "image", overwrite: false,
    }), expect.any(Function));
    const meta = await sharp(uploaded!).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 256, height: 256 });
  });
  it("rejects corrupted images and valid images in unsupported formats", async () => {
    await expect(uploadUserAvatar(Buffer.from("invalid"), "qa-user")).rejects.toBeInstanceOf(InvalidAvatarError);
    await expect(uploadUserAvatar(await image("gif"), "qa-user")).rejects.toThrow("Only JPEG, PNG and WebP images are allowed");
    expect(cloud.upload_stream).not.toHaveBeenCalled();
  });
  it("rejects Cloudinary errors and missing results", async () => {
    cloud.upload_stream.mockImplementationOnce((_opts, cb) => ({ end: () => cb(new Error("upload failure")) }));
    cloud.upload_stream.mockImplementationOnce((_opts, cb) => ({ end: () => cb(null, undefined) }));
    const buffer = await image();
    await expect(uploadUserAvatar(buffer, "qa-user")).rejects.toThrow("upload failure");
    await expect(uploadUserAvatar(buffer, "qa-user")).rejects.toThrow("Avatar upload failed");
  });
  it("handles successful, missing, and failed deletions", async () => {
    cloud.destroy.mockResolvedValueOnce({ result: "ok" }).mockResolvedValueOnce({ result: "not found" }).mockResolvedValueOnce({ result: "error" });
    await expect(deleteUserAvatar("test-id")).resolves.toBeUndefined();
    await expect(deleteUserAvatar("test-id")).resolves.toBeUndefined();
    await expect(deleteUserAvatar("test-id")).rejects.toThrow("Avatar deletion failed");
    expect(cloud.destroy).toHaveBeenCalledWith("test-id", { resource_type: "image", invalidate: true });
  });
});
