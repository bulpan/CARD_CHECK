import type { Card } from "@prisma/client";

import { getBillingCycleUtcRange } from "@/server/billing";
import { prisma } from "@/server/db";

export type CardWithPeriodLimits = Pick<
  Card,
  "id" | "userId" | "name" | "monthlyLimit" | "additionalLimit" | "additionalLimitCycleStart" | "limitResetDay" | "resetCycle" | "resetMonth"
>;

export function getEffectiveMonthlyLimit(card: Pick<Card, "monthlyLimit" | "additionalLimit">): number {
  return card.monthlyLimit + Math.max(card.additionalLimit ?? 0, 0);
}

function sameDateTime(left: Date | null, right: Date): boolean {
  return Boolean(left && left.getTime() === right.getTime());
}

async function summarizeTransactions(params: {
  userId: string;
  cardId: string;
  start: Date;
  end: Date;
}): Promise<{ usedAmount: number; transactionCount: number }> {
  const transactionWhere = {
    userId: params.userId,
    cardId: params.cardId,
    approvedAt: {
      gte: params.start,
      lt: params.end
    }
  } as const;
  const usageWhere = {
    ...transactionWhere,
    isExcluded: false
  } as const;

  const [approvals, cancels, transactionCount] = await Promise.all([
    prisma.transaction.aggregate({
      where: { ...usageWhere, isCancel: false },
      _sum: { amount: true }
    }),
    prisma.transaction.aggregate({
      where: { ...usageWhere, isCancel: true },
      _sum: { amount: true }
    }),
    prisma.transaction.count({ where: transactionWhere })
  ]);

  return {
    usedAmount: (approvals._sum.amount ?? 0) - (cancels._sum.amount ?? 0),
    transactionCount
  };
}

export async function ensureCardCurrentCycle<T extends CardWithPeriodLimits>(card: T, now: Date = new Date()): Promise<T> {
  const cycle = getBillingCycleUtcRange(card.limitResetDay, now, card.resetCycle, card.resetMonth);

  if (!card.additionalLimitCycleStart) {
    const oldestPreviousTransaction = await prisma.transaction.findFirst({
      where: {
        userId: card.userId,
        cardId: card.id,
        approvedAt: { lt: cycle.start }
      },
      orderBy: { approvedAt: "asc" },
      select: { approvedAt: true }
    });
    if (!oldestPreviousTransaction?.approvedAt) {
      const updated = await prisma.card.update({
        where: { id: card.id },
        data: { additionalLimitCycleStart: cycle.start }
      });
      return { ...card, additionalLimitCycleStart: updated.additionalLimitCycleStart } as T;
    }

    const previousStart = oldestPreviousTransaction.approvedAt;
    const { usedAmount, transactionCount } = await summarizeTransactions({
      userId: card.userId,
      cardId: card.id,
      start: previousStart,
      end: cycle.start
    });

    const updated = await prisma.$transaction(async (tx) => {
      await tx.cardPeriodSnapshot.upsert({
        where: {
          userId_cardId_cycleStart: {
            userId: card.userId,
            cardId: card.id,
            cycleStart: previousStart
          }
        },
        update: {
          cardName: card.name,
          cycleEnd: cycle.start,
          baseLimit: card.monthlyLimit,
          additionalLimit: 0,
          totalLimit: card.monthlyLimit,
          usedAmount,
          transactionCount
        },
        create: {
          userId: card.userId,
          cardId: card.id,
          cardName: card.name,
          cycleStart: previousStart,
          cycleEnd: cycle.start,
          baseLimit: card.monthlyLimit,
          additionalLimit: 0,
          totalLimit: card.monthlyLimit,
          usedAmount,
          transactionCount
        }
      });
      await tx.transaction.deleteMany({
        where: {
          userId: card.userId,
          cardId: card.id,
          approvedAt: { lt: cycle.start }
        }
      });
      return tx.card.update({
        where: { id: card.id },
        data: { additionalLimitCycleStart: cycle.start }
      });
    });
    return { ...card, additionalLimitCycleStart: updated.additionalLimitCycleStart } as T;
  }

  if (sameDateTime(card.additionalLimitCycleStart, cycle.start)) {
    return card;
  }

  const previousStart = card.additionalLimitCycleStart;
  const previousEnd = cycle.start;
  const { usedAmount, transactionCount } = await summarizeTransactions({
    userId: card.userId,
    cardId: card.id,
    start: previousStart,
    end: previousEnd
  });
  const totalLimit = getEffectiveMonthlyLimit(card);

  await prisma.$transaction([
    prisma.cardPeriodSnapshot.upsert({
      where: {
        userId_cardId_cycleStart: {
          userId: card.userId,
          cardId: card.id,
          cycleStart: previousStart
        }
      },
      update: {
        cardName: card.name,
        cycleEnd: previousEnd,
        baseLimit: card.monthlyLimit,
        additionalLimit: card.additionalLimit,
        totalLimit,
        usedAmount,
        transactionCount
      },
      create: {
        userId: card.userId,
        cardId: card.id,
        cardName: card.name,
        cycleStart: previousStart,
        cycleEnd: previousEnd,
        baseLimit: card.monthlyLimit,
        additionalLimit: card.additionalLimit,
        totalLimit,
        usedAmount,
        transactionCount
      }
    }),
    prisma.transaction.deleteMany({
      where: {
        userId: card.userId,
        cardId: card.id,
        approvedAt: { lt: cycle.start }
      }
    }),
    prisma.card.update({
      where: { id: card.id },
      data: {
        additionalLimit: 0,
        additionalLimitCycleStart: cycle.start
      }
    })
  ]);

  return { ...card, additionalLimit: 0, additionalLimitCycleStart: cycle.start } as T;
}
