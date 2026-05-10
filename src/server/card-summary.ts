import type { Card } from "@prisma/client";

import { getBillingCycleUtcRange } from "@/server/billing";
import { ensureCardCurrentCycle, getEffectiveMonthlyLimit } from "@/server/card-periods";
import { prisma } from "@/server/db";

export type CardUsageSummary = {
  monthlyTotal: number;
  effectiveMonthlyLimit: number;
  remainingLimit: number;
  cycleStart: string;
  cycleEnd: string;
};

export async function getCardUsageSummary(
  card: Pick<
    Card,
    | "id"
    | "userId"
    | "name"
    | "monthlyLimit"
    | "additionalLimit"
    | "additionalLimitCycleStart"
    | "limitResetDay"
    | "resetCycle"
    | "resetMonth"
  >
): Promise<CardUsageSummary> {
  const currentCard = await ensureCardCurrentCycle(card);
  const cycle = getBillingCycleUtcRange(
    currentCard.limitResetDay,
    new Date(),
    currentCard.resetCycle,
    currentCard.resetMonth
  );
  const baseWhere = {
    userId: card.userId,
    cardId: card.id,
    isExcluded: false,
    approvedAt: {
      gte: cycle.start,
      lt: cycle.end
    }
  } as const;

  const [approvals, cancels] = await Promise.all([
    prisma.transaction.aggregate({
      where: { ...baseWhere, isCancel: false },
      _sum: { amount: true }
    }),
    prisma.transaction.aggregate({
      where: { ...baseWhere, isCancel: true },
      _sum: { amount: true }
    })
  ]);

  const monthlyTotal = (approvals._sum.amount ?? 0) - (cancels._sum.amount ?? 0);
  const effectiveMonthlyLimit = getEffectiveMonthlyLimit(currentCard);

  return {
    monthlyTotal,
    effectiveMonthlyLimit,
    remainingLimit: effectiveMonthlyLimit - monthlyTotal,
    cycleStart: cycle.start.toISOString(),
    cycleEnd: cycle.end.toISOString()
  };
}
