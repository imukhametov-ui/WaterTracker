
import type { Request, Response, RequestHandler } from "express";
import bcrypt from "bcrypt";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";
import {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  authCookieOptions,
  refreshCookieOptions,
} from "../config/auth-cookie.js";
import {
  createSession,
  refreshSession,
  revokeSession,
} from "../services/token.service.js";

import { userProfileSelect } from "./user.controller.js";

// REGISTER
export async function register(
  req: Request,
  res: Response
): Promise<void> {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid registration data",
      errors: validation.error.flatten(),
    });
    return;
  }

  const { name, email, password } = validation.data;

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
      select: userProfileSelect,
    });

    res.status(201).json({
      message: "User registered successfully",
      user,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        message: "User with this email already exists",
      });
      return;
    }

    throw error;
  }
}

// LOGIN
export async function login(
  req: Request,
  res: Response
): Promise<void> {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid login data",
      errors: validation.error.flatten(),
    });
    return;
  }

  const { email, password } = validation.data;

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...userProfileSelect,
      passwordHash: true,
    },
  });

  if (!user) {
    res.status(401).json({
      message: "Invalid email or password",
    });
    return;
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    res.status(401).json({
      message: "Invalid email or password",
    });
    return;
  }

    const session = await createSession(user.id);

  res.clearCookie(
    AUTH_COOKIE_NAME,
    authCookieOptions
  );

  res.cookie(
    REFRESH_COOKIE_NAME,
    session.refreshToken,
    {
      ...refreshCookieOptions,
      expires: session.expiresAt,
    }
  );

  const { passwordHash: _passwordHash, ...profile } = user;

  res.set("Cache-Control", "no-store");

  res.status(200).json({
    message: "Login successful",
    user: profile,
    accessToken: session.accessToken,
  });
}
// REFRESH TOKEN
export const refresh: RequestHandler = async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];

  if (typeof token !== "string" || !token) {
    res.status(401).json({
      message: "Refresh token required",
    });
    return;
  }

  const session = await refreshSession(token);

  if (!session) {
    res.status(401).json({
      message: "Invalid or expired refresh token",
    });
    return;
  }

  res.cookie(
    REFRESH_COOKIE_NAME,
    session.refreshToken,
    {
      ...refreshCookieOptions,
      expires: session.expiresAt,
    }
  );

  res.set("Cache-Control", "no-store");

  res.status(200).json({
    message: "Token refreshed successfully",
    accessToken: session.accessToken,
  });
};

// LOGOUT
export const logout: RequestHandler = async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  const accessToken = req
    .get("Authorization")
    ?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (typeof refreshToken === "string" && refreshToken) {
    await revokeSession(refreshToken);
  }

  if (accessToken) {
    await revokeSession(accessToken, "access");
  }

  res.clearCookie(
    REFRESH_COOKIE_NAME,
    refreshCookieOptions
  );

  res.clearCookie(
    AUTH_COOKIE_NAME,
    authCookieOptions
  );

  res.status(200).json({
    message: "Logout successful",
  });
};