import { NextResponse } from "next/server";

import {
  backfillCardPerformanceEntries,
  withCardPerformanceSummaries
} from "@/server/card-performance";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

function parsePerformanceId(performanceId: string): string | null {
  return typeof performanceId === "string" && performanceId.length > 0 ? performanceId : null;
}

export async function PATCH(request: Request, context: { params: Promise<{ performanceId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { performanceId } = await context.params;
  const id = parsePerformanceId(performanceId);
  if (!id) return NextResponse.json({ error: "Invalid performance id" }, { status: 400 });

  const existing = await prisma.cardPerformance.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const data: any = {};

  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "카드명을 입력해 주세요." }, { status: 400 });
    data.name = name;
  }
  if (typeof body?.match_keyword === "string") {
    const matchKeyword = body.match_keyword.trim();
    if (!matchKeyword) return NextResponse.json({ error: "SMS 매칭 키워드를 입력해 주세요." }, { status: 400 });
    data.matchKeyword = matchKeyword;
  }
  if (typeof body?.reset_day === "number") {
    const resetDay = Math.trunc(body.reset_day);
    if (resetDay < 1 || resetDay > 31) {
      return NextResponse.json({ error: "실적 리셋일은 1일부터 31일 사이로 입력해 주세요." }, { status: 400 });
    }
    data.resetDay = resetDay;
  }
  if (typeof body?.target_amount === "number") {
    const targetAmount = Math.trunc(body.target_amount);
    if (targetAmount < 0) return NextResponse.json({ error: "목표실적금액을 0원 이상으로 입력해 주세요." }, { status: 400 });
    data.targetAmount = targetAmount;
  }
  if (typeof body?.note === "string") {
    const note = body.note.trim();
    data.note = note || null;
  }
  if (typeof body?.is_active === "boolean") {
    data.isActive = body.is_active;
  }

  const performance = await prisma.cardPerformance.update({
    where: { id: existing.id },
    data
  }).catch((e: any) => {
    if (e?.code === "P2002") return null;
    throw e;
  });

  if (!performance) {
    return NextResponse.json({ error: "이미 같은 SMS 매칭 키워드의 카드 실적 설정이 있어요." }, { status: 409 });
  }

  const backfilledCount = await backfillCardPerformanceEntries(performance);
  const [withSummary] = await withCardPerformanceSummaries([performance]);
  return NextResponse.json({ performance: withSummary, backfilled_count: backfilledCount });
}

export async function DELETE(_: Request, context: { params: Promise<{ performanceId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { performanceId } = await context.params;
  const id = parsePerformanceId(performanceId);
  if (!id) return NextResponse.json({ error: "Invalid performance id" }, { status: 400 });

  const updated = await prisma.cardPerformance.updateMany({
    where: { id, userId: user.id },
    data: { isActive: false }
  });
  if (updated.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ status: "ok" });
}
