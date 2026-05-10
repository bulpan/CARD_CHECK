import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { getPublicBaseUrl } from "@/server/public-url";
import { generateIngestToken, sha256Hex } from "@/server/security";

const FINANCIAL_SMS_KEYWORDS = [
  "카드",
  "승인",
  "이용",
  "결제",
  "일시불",
  "체크",
  "취소",
  "매출",
  "잔액",
  "누적",
  "신한",
  "삼성",
  "현대",
  "국민",
  "롯데",
  "우리",
  "하나",
  "농협",
  "비씨",
  "BC",
  "KB",
  "토스",
  "카카오뱅크"
];

function splitKeywords(input: string | null): string[] {
  return (input ?? "")
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const deviceName = typeof body?.device_name === "string" ? body.device_name.trim() : "Android";
  const plaintext = generateIngestToken();
  const tokenHash = sha256Hex(plaintext);
  const baseUrl = getPublicBaseUrl(request);

  const cards = await prisma.card.findMany({
    where: { userId: user.id, isActive: true },
    select: { name: true, matchKeywords: true }
  });
  const userKeywords = Array.from(
    new Set(cards.flatMap((card) => [card.name, ...splitKeywords(card.matchKeywords)]).filter(Boolean))
  );

  const created = await prisma.ingestToken.create({
    data: {
      userId: user.id,
      name: `Android App: ${deviceName || "Android"}`,
      tokenHash
    },
    select: { id: true, createdAt: true }
  });

  return NextResponse.json({
    token: plaintext,
    token_id: created.id,
    created_at: created.createdAt,
    ingest_url: `${baseUrl}/api/ingest`,
    web_url: `${baseUrl}/app`,
    notification_mode: "android_local_after_sms_sync",
    sms_filter: {
      sender_filters: [],
      financial_keywords: FINANCIAL_SMS_KEYWORDS,
      user_keywords: userKeywords,
      blocked_keywords: ["인증번호", "인증코드", "본인확인", "보안코드", "OTP", "일회용", "로그인"]
    }
  });
}
