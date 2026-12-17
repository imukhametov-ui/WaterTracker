
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import {
  updateProfileSchema,
  changePasswordSchema,
  updateDailyNormSchema,
} from "../validators/user.validator.js";
import {
  uploadUserAvatar,
  deleteUserAvatar,
  InvalidAvatarError,
} from "../services/avatar.service.js";

export const userProfileSelect = {
  id: true,
  name: true,
  email: true,
  gender: true,
  weight: true,
  activity: true,
  avatarUrl: true,
  dailyNorm: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.UserSelect;

// GET USER PROFILE
export async function getProfile(
  _req: Request,
  res: Response
): Promise<void> {
  const userId = res.locals.userId as string;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: userProfileSelect,
  });

  if (!user) {
    res.status(401).json({
      message: "User not found",
    });
    return;
  }

  res.status(200).json({ user });
}

// UPDATE USER PROFILE
export async function updateProfile(
  req: Request,
  res: Response
): Promise<void> {
  const userId = res.locals.userId as string;
  const validation = updateProfileSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid profile data",
      errors: validation.error.flatten(),
    });
    return;
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: validation.data,
      select: userProfileSelect,
    });

    res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        res.status(409).json({
          message: "User with this email already exists",
        });
        return;
      }

      if (error.code === "P2025") {
        res.status(401).json({
          message: "User not found",
        });
        return;
      }
    }

    throw error;
  }
}

// CHANGE PASSWORD
export async function changePassword(
  req: Request,
  res: Response
): Promise<void> {
  const userId = res.locals.userId as string;
  const validation = changePasswordSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid password data",
      errors: validation.error.flatten(),
    });
    return;
  }

  const { currentPassword, newPassword } = validation.data;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  if (!user) {
    res.status(401).json({
      message: "User not found",
    });
    return;
  }

  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash
  );

  if (!isPasswordValid) {
    res.status(400).json({
      message: "Current password is incorrect",
    });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  const result = await prisma.user.updateMany({
    where: {
      id: userId,
      passwordHash: user.passwordHash,
    },
    data: { passwordHash },
  });

  if (result.count === 0) {
    res.status(409).json({
      message: "Password change conflict. Please try again",
    });
    return;
  }

  res.status(200).json({
    message: "Password changed successfully",
  });
}

// UPDATE DAILY WATER NORM
export async function updateDailyNorm(
  req: Request,
  res: Response
): Promise<void> {
  const userId = res.locals.userId as string;
  const validation = updateDailyNormSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid daily norm data",
      errors: validation.error.flatten(),
    });
    return;
  }

  const { dailyNorm, gender, weight, activity } = validation.data;

  const data: Prisma.UserUpdateInput = {
    dailyNorm,
  };

  if (gender !== undefined) {
    data.gender = gender;
  }

  if (weight !== undefined) {
    data.weight = weight;
  }

  if (activity !== undefined) {
    data.activity = String(activity);
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: userProfileSelect,
    });

    res.status(200).json({
      message: "Daily water norm updated successfully",
      user,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      res.status(401).json({
        message: "User not found",
      });
      return;
    }

    throw error;
  }
}

// SAFE AVATAR CLEANUP
async function cleanupAvatar(publicId: string): Promise<void> {
  try {
    await deleteUserAvatar(publicId);
  } catch {
    console.error("Avatar cleanup failed:", publicId);
  }
}

// UPDATE USER AVATAR
export async function updateAvatar(
  req: Request,
  res: Response
): Promise<void> {
  const userId = res.locals.userId as string;

  if (!req.file) {
    res.status(400).json({
      message: "Avatar file is required",
    });
    return;
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      avatarPublicId: true,
    },
  });

  if (!currentUser) {
    res.status(401).json({
      message: "User not found",
    });
    return;
  }

  let uploaded: Awaited<ReturnType<typeof uploadUserAvatar>>;

  try {
    uploaded = await uploadUserAvatar(
      req.file.buffer,
      userId
    );
  } catch (error) {
    if (error instanceof InvalidAvatarError) {
      res.status(400).json({
        message: error.message,
      });
      return;
    }

    console.error("Cloudinary avatar upload failed");

    res.status(502).json({
      message: "Avatar upload failed. Please try again",
    });
    return;
  }

  let user: Prisma.UserGetPayload<{
    select: typeof userProfileSelect;
  }>;

  try {
    user = await prisma.user.update({
      where: {
        id: userId,
        avatarPublicId: currentUser.avatarPublicId,
      },
      data: {
        avatarUrl: uploaded.avatarUrl,
        avatarPublicId: uploaded.publicId,
      },
      select: userProfileSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      await cleanupAvatar(uploaded.publicId);

      res.status(409).json({
        message: "Avatar update conflict. Please try again",
      });
      return;
    }

    // Check whether the database update was committed
    // before deleting the uploaded image.
    try {
      const savedUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { avatarPublicId: true },
      });

      if (savedUser?.avatarPublicId !== uploaded.publicId) {
        await cleanupAvatar(uploaded.publicId);
      }
    } catch {
      console.error("Avatar update state could not be verified");
    }

    throw error;
  }

  if (
    currentUser.avatarPublicId &&
    currentUser.avatarPublicId !== uploaded.publicId
  ) {
    await cleanupAvatar(currentUser.avatarPublicId);
  }

  res.status(200).json({
    message: "Avatar updated successfully",
    user,
  });
}
