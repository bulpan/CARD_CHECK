import { NextResponse } from "next/server";

import { withCardPerformanceSummaries } from "@/server/card-performance";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export async function GET(_: Request, context: { params: Promise<{ performanceId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { performanceId } = await context.params;
  const performance = await prisma.cardPerformance.findFirst({
    where: { id: performanceId, userId: user.id }
  });
  if (!performance) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const entries = await prisma.cardPerformanceEntry.findMany({
    where: { userId: user.id, performanceId: performance.id },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    take: 100
  });

  return NextResponse.json({ entries });
}

export async function POST(request: Request, context: { params: Promise<{ performanceId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { performanceId } = await context.params;
  const performance = await prisma.cardPerformance.findFirst({
    where: { id: performanceId, userId: user.id }
  });
  if (!performance) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const amount = typeof body?.amount === "number" ? Math.trunc(body.amount) : 0;
  const mode = body?.mode === "subtract" ? "subtract" : "add";
  const memo = typeof body?.memo === "string" ? body.memo.trim() : "";

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "조정 금액을 1원 이상으로 입력해 주세요." }, { status: 400 });
  }

  await prisma.cardPerformanceEntry.create({
    data: {
      userId: user.id,
      performanceId: performance.id,
      signedAmount: mode === "subtract" ? -amount : amount,
      kind: mode === "subtract" ? "MANUAL_SUBTRACT" : "MANUAL_ADD",
      memo: memo || null,
      sourceLabel: performance.matchKeyword,
      occurredAt: new Date()
    }
  });

  const [withSummary] = await withCardPerformanceSummaries([performance]);
  return NextResponse.json({ performance: withSummary }, { status: 201 });
}
