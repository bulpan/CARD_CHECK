import { NextResponse } from "next/server";

import { isAdminEmail, setAdminSessionCookie } from "@/server/admin-auth";
import { createSession, setSessionCookie } from "@/server/auth";
import { prisma } from "@/server/db";
import { normalizeEmail } from "@/server/email-auth";
import { verifyPassword } from "@/server/password";
import { checkRateLimit } from "@/server/rate-limit";

function getClientKey(request: Request, email: string): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return `admin-login:${ip}:${email}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(typeof body?.username === "string" ? body.username : "");
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: "이메일과 비밀번호를 입력해 주세요." }, { status: 400 });
  }

  const rateLimit = checkRateLimit({
    key: getClientKey(request, email),
    limit: 8,
    windowMs: 15 * 60 * 1000
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "로그인 시도가 너무 많아요. 잠시 후 다시 시도해 주세요." }, { status: 429 });
  }

  if (!isAdminEmail(email)) {
    return NextResponse.json({ error: "어드민 계정을 확인해 주세요." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = await verifyPassword(password, user?.passwordHash);
  if (!user || user.deletedAt || !user.emailVerifiedAt || !passwordOk) {
    return NextResponse.json({ error: "어드민 계정을 확인해 주세요." }, { status: 401 });
  }

  const session = await createSession(user.id);
  const response = NextResponse.json({ status: "ok" });
  setSessionCookie(response, session.token, session.expires);
  setAdminSessionCookie(response, email);
  return response;
}
