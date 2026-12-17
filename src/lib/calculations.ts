import type { Expense, Friend, Settlement } from "../types";
import {
  daysInMonth,
  diffDays,
  formatMonthName,
  formatShortDate,
  getPreviousMonth,
  parseLocalDate,
} from "./date";
import { formatRupees } from "./money";

export type UnpaidItem = {
  expenseId: string;
  label: string;
  date: string;
  originalPaise: number;
  remainingPaise: number;
};

export type FriendLedger = {
  friend: Friend;
  /** Positive: friend owes me. Negative: I owe friend. Zero: settled. */
  netPaise: number;
  daysPending: number;
  isOverdue: boolean; // >= 7 days
  unpaidItems: UnpaidItem[];
};

export type PendingSummary = {
  toCollectPaise: number;
  toCollectCount: number;
  toPayPaise: number;
  toPayCount: number;
};

export type MonthlyCategoryRow = {
  category: string;
  lastMonthPaise: number;
  thisMonthPaise: number;
  changePaise: number;
  changeLabel: string;
};

export type MonthlyComparison = {
  thisMonthLabel: string;
  lastMonthLabel: string;
  thisPeriodEndDay: number;
  lastPeriodEndDay: number;
  rows: MonthlyCategoryRow[];
  totalLastMonthPaise: number;
  totalThisMonthPaise: number;
  totalChangePaise: number;
  totalChangeLabel: string;
};

export type PaidMethodTotals = {
  upiPaise: number;
  cashPaise: number;
  totalPaidPaise: number;
};

type DebtLot = {
  expenseId: string;
  label: string;
  date: string;
  originalPaise: number;
  remainingPaise: number;
};

function consumeOldest(queue: DebtLot[], amountToClear: number): number {
  let remaining = amountToClear;
  while (remaining > 0 && queue.length > 0) {
    const head = queue[0];
    if (head.remainingPaise <= remaining) {
      remaining -= head.remainingPaise;
      queue.shift();
    } else {
      head.remainingPaise -= remaining;
      remaining = 0;
    }
  }
  return remaining;
}

/**
 * Computes net balance, FIFO unpaid items, and days pending for a single friend.
 * Rule 2: ignores debts between two other friends.
 * Rule 5: offsetting debts and settlements clear the oldest expenses first.
 */
export function computeFriendLedger(
  friend: Friend,
  expenses: Expense[],
  settlements: Settlement[],
  today: string,
): FriendLedger {
  const owesMeQueue: DebtLot[] = [];
  const iOweQueue: DebtLot[] = [];

  const sortedExpenses = [...expenses].sort((a, b) => a.date.localeCompare(b.date));

  for (const exp of sortedExpenses) {
    const label = exp.note.trim() || exp.category;
    if (exp.paidBy === "me") {
      const friendShare = exp.shares.find((s) => s.personId === friend.id)?.paise ?? 0;
      if (friendShare > 0) {
        owesMeQueue.push({
          expenseId: exp.id,
          label,
          date: exp.date,
          originalPaise: friendShare,
          remainingPaise: friendShare,
        });
      }
    } else if (exp.paidBy === friend.id) {
      const myShare = exp.shares.find((s) => s.personId === "me")?.paise ?? 0;
      if (myShare > 0) {
        iOweQueue.push({
          expenseId: exp.id,
          label,
          date: exp.date,
          originalPaise: myShare,
          remainingPaise: myShare,
        });
      }
    }
  }

  const friendSettlements = settlements
    .filter((s) => s.friendId === friend.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const s of friendSettlements) {
    if (s.direction === "friendPaidMe") {
      const excess = consumeOldest(owesMeQueue, s.amountPaise);
      if (excess > 0) {
        iOweQueue.push({
          expenseId: s.id,
          label: "Advance / Overpayment",
          date: s.date,
          originalPaise: excess,
          remainingPaise: excess,
        });
        iOweQueue.sort((a, b) => a.date.localeCompare(b.date));
      }
    } else {
      const excess = consumeOldest(iOweQueue, s.amountPaise);
      if (excess > 0) {
        owesMeQueue.push({
          expenseId: s.id,
          label: "Advance / Overpayment",
          date: s.date,
          originalPaise: excess,
          remainingPaise: excess,
        });
        owesMeQueue.sort((a, b) => a.date.localeCompare(b.date));
      }
    }
  }

  // Offset opposing debts oldest-first
  while (owesMeQueue.length > 0 && iOweQueue.length > 0) {
    const a = owesMeQueue[0];
    const b = iOweQueue[0];
    const cleared = Math.min(a.remainingPaise, b.remainingPaise);
    a.remainingPaise -= cleared;
    b.remainingPaise -= cleared;
    if (a.remainingPaise === 0) owesMeQueue.shift();
    if (b.remainingPaise === 0) iOweQueue.shift();
  }

  const totalOwesMe = owesMeQueue.reduce((sum, lot) => sum + lot.remainingPaise, 0);
  const totalIOwe = iOweQueue.reduce((sum, lot) => sum + lot.remainingPaise, 0);
  const netPaise = totalOwesMe - totalIOwe;

  const activeQueue = netPaise > 0 ? owesMeQueue : netPaise < 0 ? iOweQueue : [];
  const daysPending =
    activeQueue.length > 0 ? Math.max(0, diffDays(activeQueue[0].date, today)) : 0;

  return {
    friend,
    netPaise,
    daysPending,
    isOverdue: netPaise !== 0 && daysPending >= 7,
    unpaidItems: activeQueue.map((lot) => ({ ...lot })),
  };
}

export function computeAllBalances(
  friends: Friend[],
  expenses: Expense[],
  settlements: Settlement[],
  today: string,
): FriendLedger[] {
  return friends
    .map((friend) => computeFriendLedger(friend, expenses, settlements, today))
    .sort((a, b) => {
      // Non-zero first: overdue/highest days pending first, then largest absolute balance
      if ((a.netPaise === 0) !== (b.netPaise === 0)) {
        return a.netPaise === 0 ? 1 : -1;
      }
      if (a.daysPending !== b.daysPending) {
        return b.daysPending - a.daysPending;
      }
      return Math.abs(b.netPaise) - Math.abs(a.netPaise);
    });
}

export function computePendingSummary(ledgers: FriendLedger[]): PendingSummary {
  let toCollectPaise = 0;
  let toCollectCount = 0;
  let toPayPaise = 0;
  let toPayCount = 0;

  for (const l of ledgers) {
    if (l.netPaise > 0) {
      toCollectPaise += l.netPaise;
      toCollectCount += 1;
    } else if (l.netPaise < 0) {
      toPayPaise += Math.abs(l.netPaise);
      toPayCount += 1;
    }
  }

  return { toCollectPaise, toCollectCount, toPayPaise, toPayCount };
}

/**
 * Rule 1, 2, 3: Your spending is your own share in expenses (settlements excluded).
 */
export function getMySharePaise(expense: Expense): number {
  return expense.shares.find((s) => s.personId === "me")?.paise ?? 0;
}

export function computeMonthSpendingPaise(
  expenses: Expense[],
  year: number,
  month: number,
  maxDay?: number,
): number {
  let total = 0;
  for (const exp of expenses) {
    const parsed = parseLocalDate(exp.date);
    if (parsed.year === year && parsed.month === month) {
      if (maxDay === undefined || parsed.day <= maxDay) {
        total += getMySharePaise(exp);
      }
    }
  }
  return total;
}

export function formatChangeLabel(lastMonthPaise: number, thisMonthPaise: number): string {
  if (lastMonthPaise === 0) {
    return thisMonthPaise > 0 ? "New" : "Rs 0";
  }
  const diff = thisMonthPaise - lastMonthPaise;
  if (diff === 0) {
    return "Rs 0 (0%)";
  }
  const pct = Math.round((diff / lastMonthPaise) * 100);
  const sign = diff > 0 ? "+" : "-";
  const pctPrefix = pct > 0 ? "+" : "";
  return `${sign}${formatRupees(Math.abs(diff))} (${pctPrefix}${pct}%)`;
}

/**
 * Rule 6 & 7: Equal-period monthly comparison.
 * Compares days 1..todayDay of this month vs days 1..min(todayDay, lastDayOfPrevMonth) of last month.
 */
export function computeMonthlyComparison(
  expenses: Expense[],
  today: string,
): MonthlyComparison {
  const { year: thisYear, month: thisMonth, day: todayDay } = parseLocalDate(today);
  const prev = getPreviousMonth(thisYear, thisMonth);
  const lastPeriodEndDay = Math.min(todayDay, daysInMonth(prev.year, prev.month));

  const categoryTotals = new Map<string, { last: number; current: number }>();

  for (const exp of expenses) {
    const myShare = getMySharePaise(exp);
    if (myShare <= 0) continue;

    const d = parseLocalDate(exp.date);
    const inThisPeriod =
      d.year === thisYear && d.month === thisMonth && d.day >= 1 && d.day <= todayDay;
    const inLastPeriod =
      d.year === prev.year && d.month === prev.month && d.day >= 1 && d.day <= lastPeriodEndDay;

    if (!inThisPeriod && !inLastPeriod) continue;

    const entry = categoryTotals.get(exp.category) ?? { last: 0, current: 0 };
    if (inThisPeriod) entry.current += myShare;
    if (inLastPeriod) entry.last += myShare;
    categoryTotals.set(exp.category, entry);
  }

  const rows: MonthlyCategoryRow[] = Array.from(categoryTotals.entries())
    .map(([category, vals]) => ({
      category,
      lastMonthPaise: vals.last,
      thisMonthPaise: vals.current,
      changePaise: vals.current - vals.last,
      changeLabel: formatChangeLabel(vals.last, vals.current),
    }))
    .sort((a, b) => b.thisMonthPaise - a.thisMonthPaise || b.lastMonthPaise - a.lastMonthPaise);

  const totalLastMonthPaise = rows.reduce((s, r) => s + r.lastMonthPaise, 0);
  const totalThisMonthPaise = rows.reduce((s, r) => s + r.thisMonthPaise, 0);

  return {
    thisMonthLabel: formatMonthName(thisYear, thisMonth),
    lastMonthLabel: formatMonthName(prev.year, prev.month),
    thisPeriodEndDay: todayDay,
    lastPeriodEndDay,
    rows,
    totalLastMonthPaise,
    totalThisMonthPaise,
    totalChangePaise: totalThisMonthPaise - totalLastMonthPaise,
    totalChangeLabel: formatChangeLabel(totalLastMonthPaise, totalThisMonthPaise),
  };
}

/**
 * Sums UPI and Cash totals for expenses paid by "me" in the current month up to today.
 */
export function computeMonthlyPaidByMethod(
  expenses: Expense[],
  today: string,
): PaidMethodTotals {
  const { year, month, day } = parseLocalDate(today);
  let upiPaise = 0;
  let cashPaise = 0;

  for (const exp of expenses) {
    if (exp.paidBy !== "me") continue;
    const d = parseLocalDate(exp.date);
    if (d.year === year && d.month === month && d.day >= 1 && d.day <= day) {
      if (exp.method === "UPI") upiPaise += exp.amountPaise;
      else cashPaise += exp.amountPaise;
    }
  }

  return {
    upiPaise,
    cashPaise,
    totalPaidPaise: upiPaise + cashPaise,
  };
}

/**
 * Formats phone numbers for WhatsApp click-to-chat:
 * digits only with country code; adds 91 to 10-digit numbers.
 */
export function formatWhatsAppPhone(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildReminderMessage(
  friend: Friend,
  ledger: FriendLedger,
  myUpiId?: string,
): string {
  const totalText = formatRupees(Math.max(0, ledger.netPaise));
  const lines: string[] = [
    `Hi ${friend.name}, a quick reminder that ${totalText} is pending.`,
  ];

  for (const item of ledger.unpaidItems) {
    const dateStr = formatShortDate(item.date);
    if (item.remainingPaise < item.originalPaise) {
      lines.push(
        `- ${item.label}, ${dateStr}: ${formatRupees(item.remainingPaise)} left of ${formatRupees(item.originalPaise)}`,
      );
    } else {
      lines.push(`- ${item.label}, ${dateStr}: ${formatRupees(item.remainingPaise)}`);
    }
  }

  const trimmedUpi = myUpiId?.trim();
  if (trimmedUpi) {
    lines.push(`UPI ID: ${trimmedUpi}`);
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(
  friend: Friend,
  ledger: FriendLedger,
  myUpiId?: string,
): string {
  const message = buildReminderMessage(friend, ledger, myUpiId);
  const encoded = encodeURIComponent(message);
  const formattedPhone = formatWhatsAppPhone(friend.phone);
  if (formattedPhone) {
    return `https://wa.me/${formattedPhone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
