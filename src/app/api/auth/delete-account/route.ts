import { NextResponse, type NextRequest } from "next/server";

import { clearSessionCookie, SESSION_COOKIE_NAME } from "@/server/auth";
import { prisma } from "@/server/db";
import { sha256Hex } from "@/server/security";

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const hashedToken = sha256Hex(token);
  const session = await prisma.session.findUnique({
    where: { sessionToken: hashedToken },
    select: { userId: true }
  });

  if (!session?.userId) {
    const unauthorizedResponse = NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    clearSessionCookie(unauthorizedResponse);
    return unauthorizedResponse;
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.pageView.deleteMany({ where: { userId: session.userId } });
    await transaction.user.delete({ where: { id: session.userId } });
  });

  const response = NextResponse.json({ status: "ok" });
  clearSessionCookie(response);
  return response;
}
