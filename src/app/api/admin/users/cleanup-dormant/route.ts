import { NextResponse } from "next/server";

import { getCurrentAdmin } from "@/server/admin-auth";
import { prisma } from "@/server/db";
import { getDormantSignupUserWhere } from "@/server/user-cleanup";

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (body?.confirm !== true) {
    return NextResponse.json({ error: "정리 확인 값이 필요합니다." }, { status: 400 });
  }

  const candidates = await prisma.user.findMany({
    where: getDormantSignupUserWhere(),
    select: { id: true, email: true }
  });
  const userIds = candidates.map((user) => user.id);

  if (userIds.length === 0) {
    return NextResponse.json({ status: "ok", deleted_count: 0, deleted_emails: [] });
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.pageView.deleteMany({ where: { userId: { in: userIds } } });
    await transaction.user.deleteMany({ where: { id: { in: userIds } } });
  });

  return NextResponse.json({
    status: "ok",
    deleted_count: userIds.length,
    deleted_emails: candidates.map((user) => user.email).filter(Boolean)
  });
}
