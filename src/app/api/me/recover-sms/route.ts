import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { getBillingCycleUtcRange } from "@/server/billing";
import { recordCardPerformanceForTransaction } from "@/server/card-performance";
import { ensureCardCurrentCycle, getEffectiveMonthlyLimit } from "@/server/card-periods";
import { prisma } from "@/server/db";
import { matchCardForTextDetail } from "@/server/matching";
import { parsePaymentText } from "@/server/parsing";
import { buildSmsRawHash, buildStoredSmsSummary } from "@/server/transaction-privacy";

const MAX_RAW_TEXT_LENGTH = 4000;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const rawText = typeof body?.raw_text === "string" ? body.raw_text.trim() : "";
  const explicitCardId = typeof body?.card_id === "string" && body.card_id ? body.card_id : null;

  if (!rawText) return NextResponse.json({ error: "승인 문자 원문을 입력해 주세요." }, { status: 400 });
  if (rawText.length > MAX_RAW_TEXT_LENGTH) {
    return NextResponse.json({ error: `문자 내용이 너무 길어요. 최대 ${MAX_RAW_TEXT_LENGTH}자까지 가능합니다.` }, { status: 413 });
  }

  const parsed = parsePaymentText(rawText);
  const amount = typeof body?.amount === "number" ? body.amount : parsed.amount;
  if (!amount || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "문자에서 결제 금액을 찾지 못했어요." }, { status: 400 });
  }

  const approvedAt = typeof body?.approved_at === "string" ? new Date(body.approved_at) : parsed.approvedAt;
  const finalApprovedAt = approvedAt && !Number.isNaN(approvedAt.getTime()) ? approvedAt : new Date();
  const isCancel = Boolean(typeof body?.is_cancel === "boolean" ? body.is_cancel : parsed.isCancel);
  const rawHash = buildSmsRawHash(rawText);

  const userCards = await prisma.card.findMany({
    where: { userId: user.id, isActive: true },
    orderBy: { createdAt: "asc" }
  });

  const explicitCard = explicitCardId
    ? userCards.find((card) => card.id === explicitCardId) ?? null
    : null;
  const matchedDetail = explicitCard
    ? null
    : matchCardForTextDetail({
        cards: userCards,
        rawText,
        sourceCardLabel: parsed.sourceCardLabel
      });
  const matchedCandidate = explicitCard ?? matchedDetail?.card ?? null;

  if (!matchedCandidate) {
    return NextResponse.json(
      { error: "어느 항목에 넣을지 찾지 못했어요. 항목을 직접 선택해서 다시 시도해 주세요." },
      { status: 400 }
    );
  }

  const matchedCard = await ensureCardCurrentCycle(matchedCandidate);
  const smsMatchedKeyword = explicitCard ? null : matchedDetail?.matchedKeyword ?? null;
  const normalizedAmount = Math.trunc(amount);
  const storedSummary = buildStoredSmsSummary({
    amount: normalizedAmount,
    approvedAt: finalApprovedAt,
    isCancel,
    rawText,
    sourceCardLabel: parsed.sourceCardLabel,
    smsMatchedKeyword
  });
  const existingTx = await prisma.transaction.findFirst({
    where: {
      userId: user.id,
      rawHash,
      amount: normalizedAmount,
      approvedAt: finalApprovedAt,
      isCancel
    },
    orderBy: { createdAt: "desc" }
  });

  let transaction;
  if (existingTx) {
    const updateData: {
      cardId?: string;
      sourceCardLabel?: string;
      smsMatchedKeyword?: string;
    } = {};
    if (!existingTx.cardId) updateData.cardId = matchedCard.id;
    if (parsed.sourceCardLabel && !existingTx.sourceCardLabel) updateData.sourceCardLabel = parsed.sourceCardLabel;
    if (smsMatchedKeyword && !existingTx.smsMatchedKeyword) updateData.smsMatchedKeyword = smsMatchedKeyword;
    transaction =
      Object.keys(updateData).length > 0
        ? await prisma.transaction.update({
            where: { id: existingTx.id },
            data: updateData
          })
        : existingTx;
  } else {
    transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        cardId: matchedCard.id,
        amount: normalizedAmount,
        rawText: storedSummary,
        rawHash,
        sourceCardLabel: parsed.sourceCardLabel,
        smsMatchedKeyword,
        approvedAt: finalApprovedAt,
        isCancel
      }
    });
  }
  const matchedPerformance = await recordCardPerformanceForTransaction({
    userId: user.id,
    transaction,
    rawText,
    sourceCardLabel: parsed.sourceCardLabel
  });

  const cycle = getBillingCycleUtcRange(
    matchedCard.limitResetDay,
    new Date(),
    matchedCard.resetCycle,
    matchedCard.resetMonth
  );
  const baseWhere = {
    userId: user.id,
    cardId: matchedCard.id,
    isExcluded: false,
    approvedAt: { gte: cycle.start, lt: cycle.end }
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
  const effectiveMonthlyLimit = getEffectiveMonthlyLimit(matchedCard);

  return NextResponse.json({
    status: "ok",
    duplicate: Boolean(existingTx),
    transaction_id: transaction.id,
    card_id: matchedCard.id,
    card_name: matchedCard.name,
    sms_matched_keyword: transaction.smsMatchedKeyword,
    performance_id: matchedPerformance?.id ?? null,
    billing: {
      monthly_total: monthlyTotal,
      monthly_limit: effectiveMonthlyLimit,
      remaining_limit: effectiveMonthlyLimit - monthlyTotal,
      cycle_start: cycle.start.toISOString(),
      cycle_end: cycle.end.toISOString()
    }
  }, { status: existingTx ? 200 : 201 });
}
