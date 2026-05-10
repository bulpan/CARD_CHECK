import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { getBillingCycleUtcRange } from "@/server/billing";
import { ensureCardCurrentCycle } from "@/server/card-periods";
import { getCardUsageSummary } from "@/server/card-summary";
import { prisma } from "@/server/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cards = await prisma.card.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" }
  });

  const cardsWithSummary = await Promise.all(
    cards.map(async (card) => {
      const currentCard = await ensureCardCurrentCycle(card);
      return {
        ...currentCard,
        summary: await getCardUsageSummary(currentCard)
      };
    })
  );

  return NextResponse.json({ cards: cardsWithSummary });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const monthlyLimit = typeof body?.monthly_limit === "number" ? Math.trunc(body.monthly_limit) : 0;
  const additionalLimit = typeof body?.additional_limit === "number" ? Math.trunc(body.additional_limit) : 0;
  const benefitThreshold = typeof body?.benefit_threshold === "number" ? Math.trunc(body.benefit_threshold) : 0;
  const limitResetDay = typeof body?.limit_reset_day === "number" ? Math.trunc(body.limit_reset_day) : 1;
  const resetCycle = body?.reset_cycle === "yearly" ? "yearly" : "monthly";
  const resetMonth = typeof body?.reset_month === "number" ? Math.trunc(body.reset_month) : 1;
  const matchKeywords = typeof body?.match_keywords === "string" ? body.match_keywords.trim() : "";
  const sharedChatIds = typeof body?.shared_chat_ids === "string" ? body.shared_chat_ids.trim() : "";

  if (!name) return NextResponse.json({ error: "name is required" }, { status: 400 });
  if (!Number.isFinite(monthlyLimit) || monthlyLimit < 0) {
    return NextResponse.json({ error: "monthly_limit invalid" }, { status: 400 });
  }
  if (!Number.isFinite(additionalLimit) || additionalLimit < 0) {
    return NextResponse.json({ error: "additional_limit invalid" }, { status: 400 });
  }
  if (!Number.isFinite(benefitThreshold) || benefitThreshold < 0) {
    return NextResponse.json({ error: "benefit_threshold invalid" }, { status: 400 });
  }
  if (!Number.isFinite(limitResetDay) || limitResetDay < 1 || limitResetDay > 31) {
    return NextResponse.json({ error: "limit_reset_day invalid" }, { status: 400 });
  }
  if (!Number.isFinite(resetMonth) || resetMonth < 1 || resetMonth > 12) {
    return NextResponse.json({ error: "reset_month invalid" }, { status: 400 });
  }

  const cycle = getBillingCycleUtcRange(limitResetDay, new Date(), resetCycle, resetMonth);
  const created = await prisma.card.create({
    data: {
      userId: user.id,
      name,
      monthlyLimit,
      additionalLimit,
      additionalLimitCycleStart: cycle.start,
      benefitThreshold,
      limitResetDay,
      resetCycle,
      resetMonth,
      matchKeywords: matchKeywords || null,
      sharedChatIds: sharedChatIds || null
    }
  }).catch((error: any) => {
    if (error?.code === "P2002") return null;
    throw error;
  });
  if (!created) return NextResponse.json({ error: "이미 같은 이름의 카드가 있어요." }, { status: 409 });

  return NextResponse.json({ card: created }, { status: 201 });
}
