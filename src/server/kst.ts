const KST_OFFSET_MINUTES = 9 * 60;

export function dateFromKstParts(parts: {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour?: number;
  minute?: number;
  second?: number;
}): Date {
  const hour = parts.hour ?? 0;
  const minute = parts.minute ?? 0;
  const second = parts.second ?? 0;
  const utcMs = Date.UTC(parts.year, parts.month - 1, parts.day, hour, minute, second) - KST_OFFSET_MINUTES * 60_000;
  return new Date(utcMs);
}

export function nowKstParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  const kst = new Date(now.getTime() + KST_OFFSET_MINUTES * 60_000);
  return {
    year: kst.getUTCFullYear(),
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate()
  };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

