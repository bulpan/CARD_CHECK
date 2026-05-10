import { md5Hex } from "@/server/security";

type StoredSmsSummaryParams = {
  amount: number;
  approvedAt: Date;
  isCancel: boolean;
  rawText: string;
  sourceCardLabel?: string | null;
  smsMatchedKeyword?: string | null;
};

function normalizeRawText(rawText: string): string {
  return rawText.replace(/\s+/g, " ").trim();
}

function formatApprovedAtKst(date: Date): string {
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date);
  const map = new Map(parts.map((part) => [part.type, part.value]));
  const month = map.get("month");
  const day = map.get("day");
  const hour = map.get("hour");
  const minute = map.get("minute");
  if (!month || !day || !hour || !minute) return "";
  return `${month}/${day} ${hour}:${minute}`;
}

export function buildSmsRawHash(rawText: string): string {
  return md5Hex(normalizeRawText(rawText));
}

export function buildStoredSmsSummary(params: StoredSmsSummaryParams): string {
  const status = params.isCancel ? "취소" : "승인";
  const amount = `${Math.trunc(params.amount).toLocaleString("ko-KR")}원`;
  const dateText = formatApprovedAtKst(params.approvedAt);
  const label = extractCardHint(params.rawText, params.sourceCardLabel, params.smsMatchedKeyword);
  const chunks = [`${status} ${amount}`];
  if (label) chunks.push(`카드 ${label}`);
  if (dateText) chunks.push(dateText);
  return chunks.join(" · ");
}

function extractCardHint(
  rawText: string,
  sourceCardLabel?: string | null,
  smsMatchedKeyword?: string | null
): string | null {
  const source = sourceCardLabel?.trim();
  if (source) return source;
  const keyword = smsMatchedKeyword?.trim();
  if (keyword) return keyword;

  const text = normalizeRawText(rawText);
  const cardWithDigitsMatch = text.match(/(?<name>[A-Za-z0-9가-힣]+카드)\s*(?:\(|\[)?(?<digits>\d{2,4})(?:\)|\])?/u);
  if (cardWithDigitsMatch?.groups?.name && cardWithDigitsMatch?.groups?.digits) {
    return `${cardWithDigitsMatch.groups.name}(${cardWithDigitsMatch.groups.digits})`;
  }

  const namedCardOnlyMatch = text.match(/(?<name>[A-Za-z0-9가-힣]+카드)/u);
  if (namedCardOnlyMatch?.groups?.name) {
    const trailingDigits = text.match(/\((?<digits>\d{2,4})\)/u)?.groups?.digits;
    return trailingDigits ? `${namedCardOnlyMatch.groups.name}(${trailingDigits})` : namedCardOnlyMatch.groups.name;
  }

  return null;
}
