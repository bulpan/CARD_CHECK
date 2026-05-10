import { NextResponse } from "next/server";

import { createSession, setSessionCookie } from "@/server/auth";
import { isValidEmail, normalizeEmail } from "@/server/email-auth";
import { prisma } from "@/server/db";
import { hashPassword, validatePassword } from "@/server/password";
import { checkRateLimit } from "@/server/rate-limit";

function getClientKey(request: Request, email: string): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return `signup:${ip}:${email}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(typeof body?.email === "string" ? body.email : "");
  const password = typeof body?.password === "string" ? body.password : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const privacyConsent = body?.privacy_consent === true;

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "올바른 이메일을 입력해 주세요." }, { status: 400 });
  }

  const passwordError = validatePassword(password);
  if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });
  if (!privacyConsent) {
    return NextResponse.json({ error: "개인정보 최소 수집 안내 동의가 필요합니다." }, { status: 400 });
  }

  const rateLimit = checkRateLimit({
    key: getClientKey(request, email),
    limit: 5,
    windowMs: 60 * 60 * 1000
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요." }, { status: 429 });
  }

  const passwordHash = await hashPassword(password);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing?.emailVerifiedAt) {
    return NextResponse.json({ error: "이미 가입된 이메일입니다. 로그인해 주세요." }, { status: 409 });
  }

  const now = new Date();
  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: {
          emailVerifiedAt: now,
          passwordHash,
          name: name || existing.name
        }
      })
    : await prisma.user.create({
        data: {
          email,
          emailVerifiedAt: now,
          name: name || email.split("@")[0],
          passwordHash
        }
      });

  const session = await createSession(user.id);
  const response = NextResponse.json({
    status: "ok",
    message: "가입이 완료되었습니다."
  });
  setSessionCookie(response, session.token, session.expires);

  return response;
}
