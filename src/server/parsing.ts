import { dateFromKstParts, nowKstParts } from "@/server/kst";

type ParsedPaymentText = {
  sourceCardLabel?: string;
  amount?: number;
  approvedAt?: Date;
  isCancel?: boolean;
};

const CARD_LABEL_PATTERNS = [
  /(?<label>[^\s\[]*카드\(\d+\))\s*(?:승인|취소|결제|사용)/u,
  /(?:^|\s|\])(?<label>[A-Za-z0-9가-힣]+카드(?:\(\d+\))?)(?=\s*(?:승인|취소|결제|사용|매입))/u,
  /\[(?<label>[A-Za-z0-9가-힣]+카드(?:\(\d+\))?)\]/u
];

const AMOUNT_PATTERNS = [
  /(?:승인|취소|결제|사용|환불|매입취소)[^\d]{0,18}(?<amount>\d{1,3}(?:,\d{3})+|\d+)\s*원/u,
  /(?<amount>\d{1,3}(?:,\d{3})+|\d+)\s*원(?:\(|\s|$)/u,
  /KRW\s*(?<amount>\d{1,3}(?:,\d{3})+|\d+)/iu
];

const APPROVED_AT_PATTERNS = [
  /(?<year>20\d{2})[./-](?<month>\d{1,2})[./-](?<day>\d{1,2})\s+(?<hour>\d{1,2}):(?<minute>\d{2})/u,
  /(?<month>\d{1,2})[./-](?<day>\d{1,2})\s+(?<hour>\d{1,2}):(?<minute>\d{2})/u,
  /(?<month>\d{1,2})월\s*(?<day>\d{1,2})일\s*(?<hour>\d{1,2}):(?<minute>\d{2})/u
];

const CANCEL_RE = /(승인취소|매입취소|부분취소|결제취소|취소|환불)/u;

function toNumber(input: string | undefined): number | undefined {
  if (!input) return undefined;
  const parsed = Number(input.replaceAll(",", ""));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseSourceCardLabel(text: string): string | undefined {
  for (const pattern of CARD_LABEL_PATTERNS) {
    const match = text.match(pattern);
    const label = match?.groups?.label?.trim();
    if (label) return label;
  }
  return undefined;
}

function parseAmount(text: string): number | undefined {
  for (const pattern of AMOUNT_PATTERNS) {
    const match = text.match(pattern);
    const amount = toNumber(match?.groups?.amount);
    if (amount && amount > 0) return amount;
  }
  return undefined;
}

function parseApprovedAt(text: string, now: Date): Date | undefined {
  const nowParts = nowKstParts(now);

  for (const pattern of APPROVED_AT_PATTERNS) {
    const match = text.match(pattern);
    if (!match?.groups) continue;

    const year = Number(match.groups.year ?? nowParts.year);
    const month = Number(match.groups.month);
    const day = Number(match.groups.day);
    const hour = Number(match.groups.hour);
    const minute = Number(match.groups.minute);

    if (
      !Number.isFinite(year) ||
      !Number.isFinite(month) ||
      !Number.isFinite(day) ||
      !Number.isFinite(hour) ||
      !Number.isFinite(minute)
    ) {
      continue;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      continue;
    }

    return dateFromKstParts({ year, month, day, hour, minute, second: 0 });
  }

  return undefined;
}

export function parsePaymentText(rawText: string, now: Date = new Date()): ParsedPaymentText {
  const text = rawText.replace(/\s+/g, " ").trim();
  const sourceCardLabel = parseSourceCardLabel(text);
  const amount = parseAmount(text);
  const approvedAt = parseApprovedAt(text, now);
  const isCancel = CANCEL_RE.test(text);

  return { sourceCardLabel, amount, approvedAt, isCancel };
}
