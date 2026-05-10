import { NextResponse } from "next/server";

import { prisma } from "@/server/db";
import { sha256Hex } from "@/server/security";
import { parsePaymentText } from "@/server/parsing";
import { getBillingCycleUtcRange } from "@/server/billing";
import { recordCardPerformanceForTransaction } from "@/server/card-performance";
import { ensureCardCurrentCycle, getEffectiveMonthlyLimit } from "@/server/card-periods";
import { matchCardForTextDetail } from "@/server/matching";
import { checkRateLimit } from "@/server/rate-limit";
import { sendTelegramMessage } from "@/server/telegram";
import { buildSmsRawHash, buildStoredSmsSummary } from "@/server/transaction-privacy";

const MAX_RAW_TEXT_LENGTH = 4000;
const INGEST_LIMIT_PER_MINUTE = 60;

function getBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? null;
}

function splitChatIds(input: string | null | undefined): string[] {
  return (input ?? "")
    .split(",")
    .map((chatId) => chatId.trim())
    .filter(Boolean);
}

function logIngestEvent(event: string, data: Record<string, unknown>) {
  console.info(`[ingest:${event}] ${JSON.stringify(data)}`);
}

export async function POST(request: Request) {
  const token = getBearerToken(request);
  if (!token) return NextResponse.json({ error: "Missing bearer token" }, { status: 401 });

  const tokenHash = sha256Hex(token);
  const rateLimit = checkRateLimit({
    key: tokenHash,
    limit: INGEST_LIMIT_PER_MINUTE,
    windowMs: 60_000
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many requests", reset_at: new Date(rateLimit.resetAt).toISOString() },
      {
        status: 429,
        headers: {
          "x-ratelimit-limit": String(INGEST_LIMIT_PER_MINUTE),
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.ceil(rateLimit.resetAt / 1000))
        }
      }
    );
  }

  const ingestToken = await prisma.ingestToken.findFirst({
    where: { tokenHash, revokedAt: null },
    include: { user: true }
  });
  if (!ingestToken) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const rawText = typeof body?.raw_text === "string" ? body.raw_text : null;
  if (!rawText) {
    logIngestEvent("invalid", {
      reason: "missing_raw_text",
      token_id: ingestToken.id,
      user_id: ingestToken.userId
    });
    return NextResponse.json({ error: "raw_text is required" }, { status: 400 });
  }
  if (rawText.length > MAX_RAW_TEXT_LENGTH) {
    logIngestEvent("invalid", {
      reason: "raw_text_too_long",
      token_id: ingestToken.id,
      user_id: ingestToken.userId,
      raw_text_length: rawText.length
    });
    return NextResponse.json(
      { error: `raw_text too long. max=${MAX_RAW_TEXT_LENGTH}` },
      { status: 413 }
    );
  }

  const parsed = parsePaymentText(rawText);
  const amount = typeof body?.amount === "number" ? body.amount : parsed.amount;
  if (!amount || !Number.isFinite(amount) || amount <= 0) {
    logIngestEvent("invalid", {
      reason: "amount_missing_or_invalid",
      token_id: ingestToken.id,
      user_id: ingestToken.userId,
      raw_text_length: rawText.length,
      source_card_label: parsed.sourceCardLabel ?? null
    });
    return NextResponse.json({ error: "amount missing or invalid" }, { status: 400 });
  }

  const approvedAt =
    typeof body?.approved_at === "string" ? new Date(body.approved_at) : parsed.approvedAt;
  const isCancel = Boolean(typeof body?.is_cancel === "boolean" ? body.is_cancel : parsed.isCancel);
  const rawHash = buildSmsRawHash(rawText);

  await prisma.ingestToken.update({
    where: { id: ingestToken.id },
    data: { lastUsedAt: new Date() }
  });

  const userCards = await prisma.card.findMany({
    where: { userId: ingestToken.userId, isActive: true },
    orderBy: { createdAt: "asc" }
  });
  const matchedDetail = matchCardForTextDetail({
    cards: userCards,
    rawText,
    sourceCardLabel: parsed.sourceCardLabel
  });
  const matchedCandidate = matchedDetail?.card ?? null;
  const matchedCard = matchedCandidate ? await ensureCardCurrentCycle(matchedCandidate) : null;
  const smsMatchedKeyword = matchedDetail?.matchedKeyword ?? null;

  const finalApprovedAt =
    approvedAt && !Number.isNaN(approvedAt.getTime()) ? approvedAt : new Date();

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
      userId: ingestToken.userId,
      rawHash,
      amount: normalizedAmount,
      approvedAt: finalApprovedAt,
      isCancel
    },
    orderBy: { createdAt: "desc" }
  });
  let tx;
  if (existingTx) {
    const updateData: {
      cardId?: string;
      sourceCardLabel?: string;
      smsMatchedKeyword?: string;
    } = {};
    if (matchedCard && !existingTx.cardId) updateData.cardId = matchedCard.id;
    if (parsed.sourceCardLabel && !existingTx.sourceCardLabel) updateData.sourceCardLabel = parsed.sourceCardLabel;
    if (smsMatchedKeyword && !existingTx.smsMatchedKeyword) updateData.smsMatchedKeyword = smsMatchedKeyword;
    tx =
      Object.keys(updateData).length > 0
        ? await prisma.transaction.update({
            where: { id: existingTx.id },
            data: updateData
          })
        : existingTx;
  } else {
    tx = await prisma.transaction.create({
      data: {
        userId: ingestToken.userId,
        cardId: matchedCard?.id ?? null,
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
  const shouldNotify = !existingTx || (matchedCard && !existingTx.cardId);
  const matchedPerformance = await recordCardPerformanceForTransaction({
    userId: ingestToken.userId,
    transaction: tx,
    rawText,
    sourceCardLabel: parsed.sourceCardLabel
  });

  let billing = null as null | {
    card_id: string;
    card_name: string;
    monthly_total: number;
    monthly_limit: number;
    remaining_limit: number;
    cycle_start: string;
    cycle_end: string;
  };

  if (matchedCard) {
    const cycle = getBillingCycleUtcRange(
      matchedCard.limitResetDay,
      new Date(),
      matchedCard.resetCycle,
      matchedCard.resetMonth
    );
    const baseWhere = {
      userId: ingestToken.userId,
      cardId: matchedCard.id,
      isExcluded: false,
      approvedAt: { gte: cycle.start, lt: cycle.end }
    } as const;

    const approvals = await prisma.transaction.aggregate({
      where: { ...baseWhere, isCancel: false },
      _sum: { amount: true }
    });
    const cancels = await prisma.transaction.aggregate({
      where: { ...baseWhere, isCancel: true },
      _sum: { amount: true }
    });

    const monthlyTotal = (approvals._sum.amount ?? 0) - (cancels._sum.amount ?? 0);
    const effectiveMonthlyLimit = getEffectiveMonthlyLimit(matchedCard);
    const remaining = effectiveMonthlyLimit - monthlyTotal;

    billing = {
      card_id: matchedCard.id,
      card_name: matchedCard.name,
      monthly_total: monthlyTotal,
      monthly_limit: effectiveMonthlyLimit,
      remaining_limit: remaining,
      cycle_start: cycle.start.toISOString(),
      cycle_end: cycle.end.toISOString()
    };
  }

  const settings = await prisma.notificationSettings.findUnique({
    where: { userId: ingestToken.userId },
    select: { telegramEnabled: true, telegramChatId: true }
  });

  let telegramSent = false;
  let telegramDetail: string | null = null;
  if (matchedCard && billing && shouldNotify) {
    const displayName = ingestToken.user.name || ingestToken.user.email || "User";
    const verb = isCancel ? "취소" : "결제";
    const formatNumber = (n: number) => n.toLocaleString("ko-KR");
    const text = `[${displayName}] [${matchedCard.name}] ${formatNumber(Math.trunc(amount))}원 ${verb}\n이번 주기 사용: ${formatNumber(
      billing.monthly_total
    )}원 / 잔여 예산: ${formatNumber(billing.remaining_limit)}원`;
    const chatIds = new Set<string>([
      ...(settings?.telegramEnabled ? splitChatIds(settings.telegramChatId) : []),
      ...splitChatIds(matchedCard.sharedChatIds)
    ]);

    if (chatIds.size === 0) {
      telegramDetail = "No chat IDs configured";
    } else {
      const errors: string[] = [];
      for (const chatId of chatIds) {
        try {
          await sendTelegramMessage(chatId, text);
          telegramSent = true;
        } catch (e: any) {
          errors.push(`${chatId}: ${e?.message ? String(e.message) : "Telegram send failed"}`);
        }
      }
      telegramDetail = errors.length > 0 ? errors.join("; ") : "sent";
    }
  }

  logIngestEvent("accepted", {
    token_id: ingestToken.id,
    user_id: ingestToken.userId,
    transaction_id: tx.id,
    duplicate: Boolean(existingTx),
    card_id: tx.cardId,
    card_name: matchedCard?.name ?? null,
    sms_matched_keyword: tx.smsMatchedKeyword,
    amount: normalizedAmount,
    approved_at: (tx.approvedAt ?? finalApprovedAt).toISOString(),
    telegram_sent: telegramSent,
    telegram_detail: telegramDetail,
    billing_total: billing?.monthly_total ?? null,
    performance_id: matchedPerformance?.id ?? null,
    performance_name: matchedPerformance?.name ?? null
  });

  return NextResponse.json(
    {
      status: "ok",
      transaction_id: tx.id,
      duplicate: Boolean(existingTx),
      card_id: tx.cardId,
      sms_matched_keyword: tx.smsMatchedKeyword,
      performance_id: matchedPerformance?.id ?? null,
      approved_at: (tx.approvedAt ?? finalApprovedAt).toISOString(),
      telegram_sent: telegramSent,
      telegram_detail: telegramDetail,
      billing
    },
    {
      headers: {
        "x-ratelimit-limit": String(INGEST_LIMIT_PER_MINUTE),
        "x-ratelimit-remaining": String(rateLimit.remaining),
        "x-ratelimit-reset": String(Math.ceil(rateLimit.resetAt / 1000))
      }
    }
  );
}
