import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { CURRENT_POLICY_VERSION } from "@/server/policy";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (body?.agree !== true) {
    return NextResponse.json({ error: "개정 약관과 개인정보처리방침 동의가 필요합니다." }, { status: 400 });
  }

  const acceptedAt = new Date();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      policyAcceptedAt: acceptedAt,
      policyAcceptedVersion: CURRENT_POLICY_VERSION
    }
  });

  return NextResponse.json({
    status: "ok",
    policy_version: CURRENT_POLICY_VERSION,
    accepted_at: acceptedAt.toISOString()
  });
}
