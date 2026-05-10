import { daysInMonth, dateFromKstParts, nowKstParts } from "@/server/kst";

export function getBillingCycleUtcRange(limitResetDay: number, now?: Date): {
  start: Date;
  end: Date;
};
export function getBillingCycleUtcRange(
  limitResetDay: number,
  now: Date,
  resetCycle: string,
  resetMonth: number
): {
  start: Date;
  end: Date;
};
export function getBillingCycleUtcRange(
  limitResetDay: number,
  now: Date = new Date(),
  resetCycle: string = "monthly",
  resetMonth: number = 1
): {
  start: Date;
  end: Date;
} {
  const day = Math.min(Math.max(limitResetDay, 1), 31);
  const cycle = resetCycle === "yearly" ? "yearly" : "monthly";
  const month = Math.min(Math.max(resetMonth || 1, 1), 12);
  const nowParts = nowKstParts(now);

  if (cycle === "yearly") {
    const currentResetDay = Math.min(day, daysInMonth(nowParts.year, month));
    const currentReset = dateFromKstParts({
      year: nowParts.year,
      month,
      day: currentResetDay,
      hour: 0,
      minute: 0,
      second: 0
    });

    const startYear = now >= currentReset ? nowParts.year : nowParts.year - 1;
    const startDay = Math.min(day, daysInMonth(startYear, month));
    const endYear = startYear + 1;
    const endDay = Math.min(day, daysInMonth(endYear, month));

    return {
      start: dateFromKstParts({ year: startYear, month, day: startDay, hour: 0, minute: 0, second: 0 }),
      end: dateFromKstParts({ year: endYear, month, day: endDay, hour: 0, minute: 0, second: 0 })
    };
  }

  const currentMonthDays = daysInMonth(nowParts.year, nowParts.month);
  const currentMonthResetDay = Math.min(day, currentMonthDays);

  const isAfterReset = nowParts.day >= currentMonthResetDay;

  let startYear = nowParts.year;
  let startMonth = nowParts.month;
  if (!isAfterReset) {
    startMonth -= 1;
    if (startMonth === 0) {
      startMonth = 12;
      startYear -= 1;
    }
  }

  const startMonthDays = daysInMonth(startYear, startMonth);
  const startDay = Math.min(day, startMonthDays);

  const start = dateFromKstParts({ year: startYear, month: startMonth, day: startDay, hour: 0, minute: 0, second: 0 });

  let endYear = startYear;
  let endMonth = startMonth + 1;
  if (endMonth === 13) {
    endMonth = 1;
    endYear += 1;
  }
  const endMonthDays = daysInMonth(endYear, endMonth);
  const endDay = Math.min(day, endMonthDays);
  const end = dateFromKstParts({ year: endYear, month: endMonth, day: endDay, hour: 0, minute: 0, second: 0 });

  return { start, end };
}
