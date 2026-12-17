
import multer from "multer";
import type { RequestHandler } from "express";

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new Error("Only JPEG, PNG and WebP images are allowed"));
      return;
    }

    callback(null, true);
  },
});

export const uploadAvatar: RequestHandler = (req, res, next) => {
  upload.single("avatar")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
          message: "Avatar must not exceed 5 MB",
        });
        return;
      }

      res.status(400).json({
        message: "Invalid avatar upload",
      });
      return;
    }

    if (error) {
      res.status(400).json({
        message: "Only JPEG, PNG and WebP images are allowed",
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        message: "Avatar file is required",
      });
      return;
    }

    next();
  });
};
