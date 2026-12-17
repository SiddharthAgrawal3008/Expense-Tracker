const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type ParsedDate = {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
};

export function parseLocalDate(dateStr: string): ParsedDate {
  const [y, m, d] = dateStr.split("-").map(Number);
  return { year: y, month: m, day: d };
}

export function formatLocalDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayLocalDate(now: Date = new Date()): string {
  return formatLocalDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Pure calendar-day difference (toDate - fromDate) using UTC midnight to avoid DST shifts.
 */
export function diffDays(fromDateStr: string, toDateStr: string): number {
  const a = parseLocalDate(fromDateStr);
  const b = parseLocalDate(toDateStr);
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86_400_000);
}

export function addDays(dateStr: string, deltaDays: number): string {
  const { year, month, day } = parseLocalDate(dateStr);
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return formatLocalDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getPreviousMonth(year: number, month: number): { year: number; month: number } {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

export function formatShortDate(dateStr: string): string {
  const { month, day } = parseLocalDate(dateStr);
  const monthLabel = SHORT_MONTHS[month - 1] ?? "";
  return `${day} ${monthLabel}`;
}

export function formatMonthName(year: number, month: number): string {
  return `${SHORT_MONTHS[month - 1] ?? ""} ${year}`;
}

export function formatLastReminded(lastRemindedAt: string | undefined, today: string): string | null {
  if (!lastRemindedAt) return null;
  const datePart = lastRemindedAt.slice(0, 10);
  const days = diffDays(datePart, today);
  if (days <= 0) return "Last reminded: today";
  if (days === 1) return "Last reminded: 1 day ago";
  return `Last reminded: ${days} days ago`;
}
