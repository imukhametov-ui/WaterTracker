
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import type { UploadApiResponse } from "cloudinary";
import { cloudinary } from "../config/cloudinary.js";

const allowedFormats = new Set([
  "jpeg",
  "png",
  "webp",
]);

export class InvalidAvatarError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidAvatarError";
  }
}

// Validate and optimize image
async function optimizeAvatar(buffer: Buffer): Promise<Buffer> {
  try {
    const image = sharp(buffer, {
      limitInputPixels: 25_000_000,
      failOn: "error",
    });

    const metadata = await image.metadata();

    if (
      !metadata.format ||
      !allowedFormats.has(metadata.format)
    ) {
      throw new InvalidAvatarError(
        "Only JPEG, PNG and WebP images are allowed"
      );
    }

    return await image
      .rotate()
      .resize(256, 256, {
        fit: "cover",
        position: "centre",
      })
      .webp({ quality: 85 })
      .toBuffer();
  } catch (error) {
    if (error instanceof InvalidAvatarError) {
      throw error;
    }

    throw new InvalidAvatarError(
      "Invalid or corrupted image"
    );
  }
}

// Upload avatar to Cloudinary
export async function uploadUserAvatar(
  buffer: Buffer,
  userId: string
): Promise<{
  avatarUrl: string;
  publicId: string;
}> {
  const optimizedImage = await optimizeAvatar(buffer);

  const uploaded = await new Promise<UploadApiResponse>(
    (resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "watertracker/avatars",
          public_id: `${userId}-${randomUUID()}`,
          resource_type: "image",
          overwrite: false,
        },
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error("Avatar upload failed"));
            return;
          }

          resolve(result);
        }
      );

      stream.end(optimizedImage);
    }
  );

  return {
    avatarUrl: uploaded.secure_url,
    publicId: uploaded.public_id,
  };
}

// Delete avatar from Cloudinary
export async function deleteUserAvatar(
  publicId: string
): Promise<void> {
  const result = await cloudinary.uploader.destroy(
    publicId,
    {
      resource_type: "image",
      invalidate: true,
    }
  );

  if (
    result.result !== "ok" &&
    result.result !== "not found"
  ) {
    throw new Error("Avatar deletion failed");
  }
}
