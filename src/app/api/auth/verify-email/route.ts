import { NextResponse } from "next/server";

import { createSession, setSessionCookie } from "@/server/auth";
import { verifyEmailToken } from "@/server/email-auth";
import { getPublicBaseUrl } from "@/server/public-url";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const baseUrl = getPublicBaseUrl(request);

  if (!token) {
    return NextResponse.redirect(`${baseUrl}/login?verify=invalid`);
  }

  const result = await verifyEmailToken(token);
  if (!result.ok) {
    return NextResponse.redirect(`${baseUrl}/login?verify=${result.reason}`);
  }

  const session = await createSession(result.userId);
  const response = NextResponse.redirect(`${baseUrl}/app?verified=1`);
  setSessionCookie(response, session.token, session.expires);
  return response;
}
