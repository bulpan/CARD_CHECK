import crypto from "node:crypto";

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

import { prisma } from "@/server/db";
import { sha256Hex } from "@/server/security";

export const SESSION_COOKIE_NAME = "card_service_session";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

export type CurrentUser = {
  id: string;
  email: string | null;
  name: string | null;
  emailVerifiedAt: Date | null;
  policyAcceptedAt: Date | null;
  policyAcceptedVersion: string | null;
};

function createRawSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

function cookieOptions(expires?: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(expires ? { expires } : {})
  };
}

export async function createSession(userId: string): Promise<{ token: string; expires: Date }> {
  const token = createRawSessionToken();
  const expires = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      sessionToken: sha256Hex(token),
      userId,
      expires
    }
  });

  return { token, expires };
}

export function setSessionCookie(response: NextResponse, token: string, expires: Date): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, cookieOptions(expires));
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...cookieOptions(),
    maxAge: 0
  });
}

export async function revokeSessionToken(token: string | undefined): Promise<void> {
  if (!token) return;
  await prisma.session.deleteMany({
    where: { sessionToken: sha256Hex(token) }
  });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { sessionToken: sha256Hex(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          emailVerifiedAt: true,
          policyAcceptedAt: true,
          policyAcceptedVersion: true,
          deletedAt: true
        }
      }
    }
  });

  if (!session) return null;

  if (session.expires <= new Date()) {
    await prisma.session.delete({ where: { sessionToken: session.sessionToken } }).catch(() => null);
    return null;
  }

  if (session.user.deletedAt || !session.user.emailVerifiedAt) return null;

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    emailVerifiedAt: session.user.emailVerifiedAt,
    policyAcceptedAt: session.user.policyAcceptedAt,
    policyAcceptedVersion: session.user.policyAcceptedVersion
  };
}
