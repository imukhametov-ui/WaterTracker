import type { RequestHandler } from "express";
import { prisma } from "../config/prisma.js";
import { verifyAccessToken } from "../services/token.service.js";

export const authenticate: RequestHandler = async (
  req,
  res,
  next
) => {
  const token = req
    .get("Authorization")
    ?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (!token) {
    res.status(401).json({
      message: "Authentication token required",
    });
    return;
  }

  const payload = verifyAccessToken(token);

  if (!payload) {
    res.status(401).json({
      message: "Invalid or expired authentication token",
    });
    return;
  }

  const session = await prisma.refreshSession.findFirst({
    where: {
      id: payload.sessionId,
      userId: payload.userId,
      expiresAt: {
        gt: new Date(),
      },
    },
    select: {
      id: true,
    },
  });

  if (!session) {
    res.status(401).json({
      message: "Authentication session expired or revoked",
    });
    return;
  }

  res.locals.userId = payload.userId;
  res.locals.sessionId = payload.sessionId;

  next();
};