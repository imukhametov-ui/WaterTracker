
import type { Request, Response, RequestHandler } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";
import { AUTH_COOKIE_NAME, authCookieOptions } from "../config/auth-cookie.js";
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

  const token = jwt.sign(
    { userId: user.id },
    env.JWT_SECRET,
    {
      expiresIn: "1h",
      algorithm: "HS256",
    }
  );

  res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions);

  const { passwordHash: _passwordHash, ...profile } = user;

  res.status(200).json({
    message: "Login successful",
    user: profile,
  });
}

// LOGOUT
export const logout: RequestHandler = (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    path: authCookieOptions.path,
    httpOnly: authCookieOptions.httpOnly,
    secure: authCookieOptions.secure,
    sameSite: authCookieOptions.sameSite,
  });

  res.status(200).json({
    message: "Logout successful",
  });
};
