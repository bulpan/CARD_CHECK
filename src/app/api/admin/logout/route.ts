import { NextResponse, type NextRequest } from "next/server";

import { clearAdminSessionCookie } from "@/server/admin-auth";
import { clearSessionCookie, revokeSessionToken, SESSION_COOKIE_NAME } from "@/server/auth";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  await revokeSessionToken(token);

  const response = NextResponse.json({ status: "ok" });
  clearAdminSessionCookie(response);
  clearSessionCookie(response);
  return response;
}
