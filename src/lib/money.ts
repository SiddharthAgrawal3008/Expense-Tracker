import type { ExpenseShare } from "../types";

export function formatRupees(paise: number): string {
  const absPaise = Math.abs(Math.round(paise));
  const whole = Math.floor(absPaise / 100);
  const rem = absPaise % 100;
  const hasPaise = rem !== 0;
  const value = absPaise / 100;

  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(hasPaise ? value : whole);

  return `Rs ${formatted}`;
}

export function parseRupeesToPaise(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100);
}

export function paiseToInputString(paise: number): string {
  if (paise <= 0) return "";
  if (paise % 100 === 0) return String(paise / 100);
  return (paise / 100).toFixed(2);
}

/**
 * Splits totalPaise equally among participantIds.
 * Leftover paise are given 1 each to the first participants in order.
 */
export function splitEquallyPaise(totalPaise: number, participantIds: string[]): ExpenseShare[] {
  const n = participantIds.length;
  if (n === 0) return [];
  const base = Math.floor(totalPaise / n);
  const remainder = totalPaise % n;
  return participantIds.map((personId, index) => ({
    personId,
    paise: base + (index < remainder ? 1 : 0),
  }));
}
