import { NextResponse } from "next/server";

import {
  createPasswordResetToken,
  isValidEmail,
  normalizeEmail,
  sendPasswordResetEmail
} from "@/server/email-auth";
import { prisma } from "@/server/db";
import { checkRateLimit } from "@/server/rate-limit";

function getClientKey(request: Request, email: string): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return `password-reset:${ip}:${email}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(typeof body?.email === "string" ? body.email : "");

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "올바른 이메일을 입력해 주세요." }, { status: 400 });
  }

  const rateLimit = checkRateLimit({
    key: getClientKey(request, email),
    limit: 5,
    windowMs: 60 * 60 * 1000
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user?.emailVerifiedAt && !user.deletedAt) {
    const token = await createPasswordResetToken(user.id);
    await sendPasswordResetEmail(email, token);
  }

  return NextResponse.json({
    status: "ok",
    message: "가입된 이메일이면 비밀번호 재설정 메일을 보냈어요."
  });
}
