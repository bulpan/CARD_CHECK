import type { CardPerformance, Transaction } from "@prisma/client";

import { getBillingCycleUtcRange } from "@/server/billing";
import { prisma } from "@/server/db";

export type CardPerformanceWithSummary = CardPerformance & {
  summary: {
    currentAmount: number;
    remainingAmount: number;
    progress: number;
    cycleStart: string;
    cycleEnd: string;
  };
};

function normalizeKeyword(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function splitPerformanceKeywords(value: string | null | undefined): string[] {
  const seen = new Set<string>();
  return (value ?? "")
    .split(",")
    .map(normalizeKeyword)
    .filter(Boolean)
    .filter((keyword) => {
      const key = keyword.toLocaleLowerCase("ko-KR");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function matchCardPerformanceForText(params: {
  performances: CardPerformance[];
  rawText: string;
  sourceCardLabel?: string | null;
}): CardPerformance | null {
  const activePerformances = params.performances.filter((performance) => performance.isActive);
  if (activePerformances.length === 0) return null;

  const haystack = `${params.sourceCardLabel ?? ""}\n${params.rawText}`;
  const matches = activePerformances
    .map((performance) => {
      const candidates = [performance.matchKeyword, performance.name]
        .map(normalizeKeyword)
        .filter(Boolean);
      const longest = candidates
        .filter((keyword) => haystack.includes(keyword))
        .sort((a, b) => b.length - a.length)[0];
      return longest ? { performance, score: longest.length } : null;
    })
    .filter(Boolean) as Array<{ performance: CardPerformance; score: number }>;

  if (matches.length === 0) return null;
  matches.sort((a, b) => b.score - a.score);
  if (matches.length > 1 && matches[0].score === matches[1].score) return null;
  return matches[0].performance;
}

export async function getCardPerformanceSummary(
  performance: CardPerformance,
  now = new Date()
): Promise<CardPerformanceWithSummary["summary"]> {
  const cycle = getBillingCycleUtcRange(performance.resetDay, now);
  const aggregate = await prisma.cardPerformanceEntry.aggregate({
    where: {
      performanceId: performance.id,
      occurredAt: { gte: cycle.start, lt: cycle.end }
    },
    _sum: { signedAmount: true }
  });
  const currentAmount = aggregate._sum.signedAmount ?? 0;
  const targetAmount = Math.max(performance.targetAmount, 0);
  const remainingAmount = Math.max(targetAmount - currentAmount, 0);
  const progress = targetAmount > 0 ? Math.min(Math.max((currentAmount / targetAmount) * 100, 0), 100) : 0;

  return {
    currentAmount,
    remainingAmount,
    progress,
    cycleStart: cycle.start.toISOString(),
    cycleEnd: cycle.end.toISOString()
  };
}

export async function withCardPerformanceSummaries(
  performances: CardPerformance[]
): Promise<CardPerformanceWithSummary[]> {
  return Promise.all(
    performances.map(async (performance) => ({
      ...performance,
      summary: await getCardPerformanceSummary(performance)
    }))
  );
}

export async function backfillCardPerformanceEntries(performance: CardPerformance): Promise<number> {
  const transactions = await prisma.transaction.findMany({
    where: {
      userId: performance.userId
    },
    orderBy: { createdAt: "asc" },
    take: 500
  });

  let createdCount = 0;
  for (const transaction of transactions) {
    const matched = matchCardPerformanceForText({
      performances: [performance],
      rawText: `${transaction.rawText}\n${transaction.smsMatchedKeyword ?? ""}`,
      sourceCardLabel: transaction.sourceCardLabel
    });
    if (!matched) continue;

    const created = await createPerformanceEntryFromTransaction(matched, transaction);
    if (created) createdCount += 1;
  }
  return createdCount;
}

export async function recordCardPerformanceForTransaction(params: {
  userId: string;
  transaction: Transaction;
  rawText: string;
  sourceCardLabel?: string | null;
}): Promise<CardPerformance | null> {
  const performances = await prisma.cardPerformance.findMany({
    where: { userId: params.userId, isActive: true },
    orderBy: { createdAt: "asc" }
  });
  const matched = matchCardPerformanceForText({
    performances,
    rawText: params.rawText,
    sourceCardLabel: params.sourceCardLabel
  });
  if (!matched) return null;

  await createPerformanceEntryFromTransaction(matched, params.transaction);
  return matched;
}

async function createPerformanceEntryFromTransaction(
  performance: CardPerformance,
  transaction: Transaction
): Promise<boolean> {
  const amount = Math.abs(transaction.amount);
  if (!amount || !transaction.id) return false;

  const signedAmount = transaction.isCancel ? -amount : amount;
  const existing = await prisma.cardPerformanceEntry.findFirst({
    where: {
      performanceId: performance.id,
      transactionId: transaction.id
    },
    select: { id: true }
  });
  if (existing) return false;

  await prisma.cardPerformanceEntry.create({
    data: {
      userId: performance.userId,
      performanceId: performance.id,
      transactionId: transaction.id,
      signedAmount,
      kind: transaction.isCancel ? "SMS_CANCEL" : "SMS_APPROVAL",
      sourceLabel: transaction.smsMatchedKeyword ?? transaction.sourceCardLabel,
      occurredAt: transaction.approvedAt ?? transaction.createdAt
    }
  });
  return true;
}
