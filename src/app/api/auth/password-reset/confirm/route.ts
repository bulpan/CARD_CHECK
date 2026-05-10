import { NextResponse } from "next/server";

import { createSession, setSessionCookie } from "@/server/auth";
import { resetPasswordWithToken } from "@/server/email-auth";
import { validatePassword } from "@/server/password";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!token) return NextResponse.json({ error: "재설정 링크가 올바르지 않아요." }, { status: 400 });

  const passwordError = validatePassword(password);
  if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });

  const result = await resetPasswordWithToken(token, password);
  if (!result.ok) {
    const message =
      result.reason === "expired"
        ? "재설정 링크가 만료되었어요. 다시 요청해 주세요."
        : "재설정 링크가 올바르지 않아요.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const session = await createSession(result.userId);
  const response = NextResponse.json({ status: "ok" });
  setSessionCookie(response, session.token, session.expires);
  return response;
}
