import crypto from "node:crypto";

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";

export const ADMIN_SESSION_COOKIE_NAME = "card_service_admin";

const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const DEFAULT_ADMIN_EMAILS = ["bulpan@gmail.com"];

export type CurrentAdmin = {
  email: string;
};

function timingSafeEqualText(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.byteLength !== rightBuffer.byteLength) return false;
  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function getAdminEmails(): string[] {
  const configured = process.env.ADMIN_EMAILS;
  if (!configured) return DEFAULT_ADMIN_EMAILS;
  return configured
    .split(",")
    .map((email) => normalizeEmail(email))
    .filter(Boolean);
}

export function getAdminEmailList(): string[] {
  return getAdminEmails();
}

function getAdminSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || `admin:${getAdminEmails().join(",")}`;
}

function signPayload(email: string, expiresAt: number): string {
  return crypto.createHmac("sha256", getAdminSessionSecret()).update(`${email}.${expiresAt}`).digest("hex");
}

function encodeTokenValue(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decodeTokenValue(value: string): string | null {
  try {
    return Buffer.from(value, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

function cookieOptions(expires?: Date) {
  const publicUrl = process.env.APP_URL || process.env.NEXTAUTH_URL || "";

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" || publicUrl.startsWith("https://"),
    path: "/",
    ...(expires ? { expires } : {})
  };
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = normalizeEmail(email);
  return getAdminEmails().some((adminEmail) => timingSafeEqualText(normalized, adminEmail));
}

export function setAdminSessionCookie(response: NextResponse, email: string): void {
  const normalizedEmail = normalizeEmail(email);
  const expires = new Date(Date.now() + ADMIN_SESSION_TTL_MS);
  const token = `${encodeTokenValue(normalizedEmail)}.${expires.getTime()}.${signPayload(normalizedEmail, expires.getTime())}`;
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, token, cookieOptions(expires));
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, "", {
    ...cookieOptions(),
    maxAge: 0
  });
}

async function getAdminFromUserSession(): Promise<CurrentAdmin | null> {
  const user = await getCurrentUser();
  return isAdminEmail(user?.email) ? { email: normalizeEmail(user!.email!) } : null;
}

export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return getAdminFromUserSession();
  }

  const [encodedEmail, expiresAtRaw, signature] = token.split(".");
  const expiresAt = Number(expiresAtRaw);
  const email = encodedEmail ? decodeTokenValue(encodedEmail) : null;
  if (!email || !Number.isFinite(expiresAt) || !signature || expiresAt <= Date.now()) {
    return getAdminFromUserSession();
  }

  const normalizedEmail = normalizeEmail(email);
  const expectedSignature = signPayload(normalizedEmail, expiresAt);
  if (!timingSafeEqualText(signature, expectedSignature)) return getAdminFromUserSession();
  if (!isAdminEmail(normalizedEmail)) return getAdminFromUserSession();

  return { email: normalizedEmail };
}
