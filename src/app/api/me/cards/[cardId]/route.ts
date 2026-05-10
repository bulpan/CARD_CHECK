import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { getBillingCycleUtcRange } from "@/server/billing";
import { ensureCardCurrentCycle } from "@/server/card-periods";
import { prisma } from "@/server/db";

function parseCardId(cardId: string): string | null {
  return typeof cardId === "string" && cardId.length > 0 ? cardId : null;
}

export async function PATCH(request: Request, context: { params: Promise<{ cardId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { cardId } = await context.params;
  const id = parseCardId(cardId);
  if (!id) return NextResponse.json({ error: "Invalid card id" }, { status: 400 });

  const existingCard = await prisma.card.findFirst({ where: { id, userId: user.id } });
  if (!existingCard) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const currentCard = await ensureCardCurrentCycle(existingCard);

  const body = await request.json().catch(() => null);
  const data: any = {};

  if (typeof body?.name === "string") {
    const v = body.name.trim();
    if (!v) return NextResponse.json({ error: "name is required" }, { status: 400 });
    data.name = v;
  }
  if (typeof body?.monthly_limit === "number") {
    const v = Math.trunc(body.monthly_limit);
    if (v < 0) return NextResponse.json({ error: "monthly_limit invalid" }, { status: 400 });
    data.monthlyLimit = v;
  }
  if (typeof body?.additional_limit === "number") {
    const v = Math.trunc(body.additional_limit);
    if (v < 0) return NextResponse.json({ error: "additional_limit invalid" }, { status: 400 });
    data.additionalLimit = v;
  }
  if (typeof body?.benefit_threshold === "number") {
    const v = Math.trunc(body.benefit_threshold);
    if (v < 0) return NextResponse.json({ error: "benefit_threshold invalid" }, { status: 400 });
    data.benefitThreshold = v;
  }
  if (typeof body?.limit_reset_day === "number") {
    const v = Math.trunc(body.limit_reset_day);
    if (v < 1 || v > 31) return NextResponse.json({ error: "limit_reset_day invalid" }, { status: 400 });
    data.limitResetDay = v;
  }
  if (typeof body?.reset_cycle === "string") {
    if (body.reset_cycle !== "monthly" && body.reset_cycle !== "yearly") {
      return NextResponse.json({ error: "reset_cycle invalid" }, { status: 400 });
    }
    data.resetCycle = body.reset_cycle;
  }
  if (typeof body?.reset_month === "number") {
    const v = Math.trunc(body.reset_month);
    if (v < 1 || v > 12) return NextResponse.json({ error: "reset_month invalid" }, { status: 400 });
    data.resetMonth = v;
  }
  if (typeof body?.match_keywords === "string") {
    const v = body.match_keywords.trim();
    data.matchKeywords = v || null;
  }
  if (typeof body?.shared_chat_ids === "string") {
    const v = body.shared_chat_ids.trim();
    data.sharedChatIds = v || null;
  }
  if (typeof body?.is_active === "boolean") {
    data.isActive = Boolean(body.is_active);
  }

  if (
    typeof data.additionalLimit === "number" ||
    typeof data.limitResetDay === "number" ||
    typeof data.resetCycle === "string" ||
    typeof data.resetMonth === "number"
  ) {
    const cycle = getBillingCycleUtcRange(
      data.limitResetDay ?? currentCard.limitResetDay,
      new Date(),
      data.resetCycle ?? currentCard.resetCycle,
      data.resetMonth ?? currentCard.resetMonth
    );
    data.additionalLimitCycleStart = cycle.start;
  }

  const card = await prisma.card.update({
    where: { id: currentCard.id },
    data
  }).catch((error: any) => {
    if (error?.code === "P2002") return null;
    throw error;
  });
  if (!card) return NextResponse.json({ error: "이미 같은 이름의 카드가 있어요." }, { status: 409 });

  return NextResponse.json({ card });
}

export async function DELETE(_: Request, context: { params: Promise<{ cardId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { cardId } = await context.params;
  const id = parseCardId(cardId);
  if (!id) return NextResponse.json({ error: "Invalid card id" }, { status: 400 });

  const updated = await prisma.card.updateMany({
    where: { id, userId: user.id },
    data: { isActive: false }
  });
  if (updated.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ status: "ok" });
}
