import { NextResponse } from "next/server";

import { createSession, setSessionCookie } from "@/server/auth";
import { prisma } from "@/server/db";
import { isValidEmail, normalizeEmail } from "@/server/email-auth";
import { verifyPassword } from "@/server/password";
import { checkRateLimit } from "@/server/rate-limit";

function getClientKey(request: Request, email: string): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return `login:${ip}:${email}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(typeof body?.email === "string" ? body.email : "");
  const password = typeof body?.password === "string" ? body.password : "";

  if (!isValidEmail(email) || !password) {
    return NextResponse.json({ error: "이메일 또는 비밀번호를 확인해 주세요." }, { status: 400 });
  }

  const rateLimit = checkRateLimit({
    key: getClientKey(request, email),
    limit: 10,
    windowMs: 15 * 60 * 1000
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "로그인 시도가 너무 많아요. 잠시 후 다시 시도해 주세요." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = await verifyPassword(password, user?.passwordHash);
  if (!user || user.deletedAt || !passwordOk) {
    return NextResponse.json({ error: "이메일 또는 비밀번호를 확인해 주세요." }, { status: 401 });
  }

  if (!user.emailVerifiedAt) {
    return NextResponse.json(
      { error: "이메일 인증이 필요해요. 가입 메일의 인증 링크를 열어 주세요.", code: "EMAIL_NOT_VERIFIED" },
      { status: 403 }
    );
  }

  const session = await createSession(user.id);
  const response = NextResponse.json({ status: "ok" });
  setSessionCookie(response, session.token, session.expires);
  return response;
}
