import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { ensureCardCurrentCycle } from "@/server/card-periods";
import { getBillingCycleUtcRange } from "@/server/billing";
import { prisma } from "@/server/db";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const cardId = url.searchParams.get("card_id");
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 30), 1), 100);

  let cardCycleWhere = {};
  let snapshots: unknown[] = [];
  if (cardId) {
    const card = await prisma.card.findFirst({
      where: { id: cardId, userId: user.id },
    });
    if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });
    const currentCard = await ensureCardCurrentCycle(card);
    const cycle = getBillingCycleUtcRange(
      currentCard.limitResetDay,
      new Date(),
      currentCard.resetCycle,
      currentCard.resetMonth
    );
    cardCycleWhere = { approvedAt: { gte: cycle.start, lt: cycle.end } };
    snapshots = await prisma.cardPeriodSnapshot.findMany({
      where: { userId: user.id, cardId },
      orderBy: { cycleStart: "desc" },
      take: 12
    });
  }

  const transactions = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      ...(cardId ? { cardId, ...cardCycleWhere } : {})
    },
    orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
    select: {
      id: true,
      amount: true,
      memo: true,
      rawText: true,
      smsMatchedKeyword: true,
      approvedAt: true,
      isCancel: true,
      isExcluded: true,
      createdAt: true,
      card: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  return NextResponse.json({ transactions, snapshots });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const cardId = typeof body?.card_id === "string" ? body.card_id : null;
  const amount = typeof body?.amount === "number" ? Math.trunc(body.amount) : 0;
  const memo = typeof body?.memo === "string" ? body.memo.trim() : "";
  const approvedAt = typeof body?.approved_at === "string" ? new Date(body.approved_at) : new Date();
  const isCancel = Boolean(body?.is_cancel);

  if (!cardId) return NextResponse.json({ error: "card_id is required" }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "amount invalid" }, { status: 400 });
  }
  if (Number.isNaN(approvedAt.getTime())) {
    return NextResponse.json({ error: "approved_at invalid" }, { status: 400 });
  }

  const card = await prisma.card.findFirst({ where: { id: cardId, userId: user.id } });
  if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });
  const currentCard = await ensureCardCurrentCycle(card);

  const transaction = await prisma.transaction.create({
    data: {
      userId: user.id,
      cardId: currentCard.id,
      amount,
      rawText: memo || "수동 추가 내역",
      sourceCardLabel: currentCard.name,
      approvedAt,
      isCancel
    },
    include: {
      card: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  return NextResponse.json({ transaction }, { status: 201 });
}
