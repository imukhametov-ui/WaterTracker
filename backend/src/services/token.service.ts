import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

const ACCESS_TOKEN_TTL = 15 * 60;
const REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60;

type TokenType = "access" | "refresh";

interface TokenPayload {
  userId: string;
  sessionId: string;
  tokenType: TokenType;
}

function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function signToken(
  userId: string,
  sessionId: string,
  tokenType: TokenType,
  expiresAt: Date
): string {
  const secret =
    tokenType === "access"
      ? env.JWT_SECRET
      : env.JWT_REFRESH_SECRET;

  return jwt.sign(
    {
      userId,
      sessionId,
      tokenType,
      exp: Math.floor(expiresAt.getTime() / 1000),
    },
    secret,
    {
      algorithm: "HS256",
      jwtid: randomUUID(),
    }
  );
}

function verifyToken(
  token: string,
  tokenType: TokenType
): TokenPayload | null {
  const secret =
    tokenType === "access"
      ? env.JWT_SECRET
      : env.JWT_REFRESH_SECRET;

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string" ||
      !decoded.userId ||
      typeof decoded.sessionId !== "string" ||
      !decoded.sessionId ||
      typeof decoded.exp !== "number" ||
      decoded.tokenType !== tokenType
    ) {
      return null;
    }

    return {
      userId: decoded.userId,
      sessionId: decoded.sessionId,
      tokenType,
    };
  } catch {
    return null;
  }
}

function createAccessToken(
  userId: string,
  sessionId: string,
  sessionExpiresAt: Date
): string {
  const expiresAt = new Date(
    Math.min(
      Date.now() + ACCESS_TOKEN_TTL * 1000,
      sessionExpiresAt.getTime()
    )
  );

  return signToken(
    userId,
    sessionId,
    "access",
    expiresAt
  );
}

export function verifyAccessToken(
  token: string
): TokenPayload | null {
  return verifyToken(token, "access");
}

export async function createSession(userId: string) {
  const sessionId = randomUUID();

  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_TTL * 1000
  );

  const refreshToken = signToken(
    userId,
    sessionId,
    "refresh",
    expiresAt
  );

  await prisma.refreshSession.create({
    data: {
      id: sessionId,
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt,
    },
  });

  return {
    accessToken: createAccessToken(
      userId,
      sessionId,
      expiresAt
    ),
    refreshToken,
    expiresAt,
  };
}

export async function refreshSession(token: string) {
  const payload = verifyToken(token, "refresh");

  if (!payload) {
    return null;
  }

  const tokenHash = hashToken(token);

  const session = await prisma.refreshSession.findFirst({
    where: {
      id: payload.sessionId,
      userId: payload.userId,
      tokenHash,
      expiresAt: {
        gt: new Date(),
      },
    },
  });

  if (!session) {
    return null;
  }

  const refreshToken = signToken(
    session.userId,
    session.id,
    "refresh",
    session.expiresAt
  );

  const result = await prisma.refreshSession.updateMany({
    where: {
      id: session.id,
      tokenHash,
      expiresAt: {
        gt: new Date(),
      },
    },
    data: {
      tokenHash: hashToken(refreshToken),
    },
  });

  if (result.count !== 1) {
    return null;
  }

  return {
    accessToken: createAccessToken(
      session.userId,
      session.id,
      session.expiresAt
    ),
    refreshToken,
    expiresAt: session.expiresAt,
  };
}

export async function revokeSession(
  token: string,
  tokenType: TokenType = "refresh"
) {
  const payload = verifyToken(token, tokenType);

  if (!payload) {
    return;
  }

  await prisma.refreshSession.deleteMany({
    where: {
      id: payload.sessionId,
      userId: payload.userId,
    },
  });
}