import { NextResponse } from "next/server";

import {
  backfillCardPerformanceEntries,
  withCardPerformanceSummaries
} from "@/server/card-performance";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

function parsePayload(body: any) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const matchKeyword = typeof body?.match_keyword === "string" ? body.match_keyword.trim() : "";
  const resetDay = typeof body?.reset_day === "number" ? Math.trunc(body.reset_day) : 1;
  const targetAmount = typeof body?.target_amount === "number" ? Math.trunc(body.target_amount) : 0;
  const note = typeof body?.note === "string" ? body.note.trim() : "";
  const isActive = typeof body?.is_active === "boolean" ? body.is_active : true;

  return { name, matchKeyword, resetDay, targetAmount, note, isActive };
}

function validatePayload(payload: ReturnType<typeof parsePayload>) {
  if (!payload.name) return "카드명을 입력해 주세요.";
  if (!payload.matchKeyword) return "SMS 매칭 키워드를 입력해 주세요.";
  if (!Number.isFinite(payload.resetDay) || payload.resetDay < 1 || payload.resetDay > 31) {
    return "실적 리셋일은 1일부터 31일 사이로 입력해 주세요.";
  }
  if (!Number.isFinite(payload.targetAmount) || payload.targetAmount < 0) {
    return "목표실적금액을 0원 이상으로 입력해 주세요.";
  }
  return null;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const performances = await prisma.cardPerformance.findMany({
    where: { userId: user.id },
    orderBy: [{ isActive: "desc" }, { createdAt: "asc" }]
  });

  return NextResponse.json({
    performances: await withCardPerformanceSummaries(performances)
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const payload = parsePayload(body);
  const error = validatePayload(payload);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const performance = await prisma.cardPerformance.create({
    data: {
      userId: user.id,
      name: payload.name,
      matchKeyword: payload.matchKeyword,
      resetDay: payload.resetDay,
      targetAmount: payload.targetAmount,
      note: payload.note || null,
      isActive: payload.isActive
    }
  }).catch((e: any) => {
    if (e?.code === "P2002") return null;
    throw e;
  });

  if (!performance) {
    return NextResponse.json({ error: "이미 같은 SMS 매칭 키워드의 카드 실적 설정이 있어요." }, { status: 409 });
  }

  const backfilledCount = await backfillCardPerformanceEntries(performance);
  const [withSummary] = await withCardPerformanceSummaries([performance]);
  return NextResponse.json({ performance: withSummary, backfilled_count: backfilledCount }, { status: 201 });
}
