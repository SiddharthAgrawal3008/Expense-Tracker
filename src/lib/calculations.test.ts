import { describe, expect, it } from "vitest";
import {
  buildReminderMessage,
  buildWhatsAppUrl,
  computeAllBalances,
  computeFriendLedger,
  computeMonthSpendingPaise,
  computeMonthlyComparison,
  computeMonthlyPaidByMethod,
  computePendingSummary,
  formatWhatsAppPhone,
} from "./calculations";
import { formatRupees, splitEquallyPaise } from "./money";
import { buildDemoData } from "./storage";
import type { Expense, Friend, Settlement } from "../types";

describe("splitEquallyPaise", () => {
  it("splits Rs 100 three ways giving leftover paise to first people", () => {
    const shares = splitEquallyPaise(10000, ["me", "aman", "riya"]);
    expect(shares).toEqual([
      { personId: "me", paise: 3334 },
      { personId: "aman", paise: 3333 },
      { personId: "riya", paise: 3333 },
    ]);
    expect(shares.reduce((sum, s) => sum + s.paise, 0)).toBe(10000);
    expect(formatRupees(shares[0].paise)).toBe("Rs 33.34");
    expect(formatRupees(shares[1].paise)).toBe("Rs 33.33");
  });
});

describe("Section 8 balance & spending test cases", () => {
  const today = "2026-12-17";
  const aman: Friend = { id: "aman", name: "Aman", phone: "9876543210" };
  const riya: Friend = { id: "riya", name: "Riya", phone: "+91 98111 22233" };
  const kabir: Friend = { id: "kabir", name: "Kabir" };
  const friends = [aman, riya, kabir];

  const expenses: Expense[] = [
    {
      id: "e1",
      amountPaise: 60000,
      category: "Food",
      note: "Dinner",
      date: "2026-12-05",
      method: "UPI",
      paidBy: "me",
      shares: splitEquallyPaise(60000, ["me", "aman", "riya"]),
    },
    {
      id: "e2",
      amountPaise: 90000,
      category: "Groceries and snacks",
      note: "Groceries",
      date: "2026-12-12",
      method: "UPI",
      paidBy: "riya",
      shares: splitEquallyPaise(90000, ["me", "riya", "kabir"]),
    },
    {
      id: "e3",
      amountPaise: 24000,
      category: "Travel",
      note: "Auto",
      date: "2026-12-14",
      method: "Cash",
      paidBy: "me",
      shares: splitEquallyPaise(24000, ["me", "aman"]),
    },
    {
      id: "e4",
      amountPaise: 5000,
      category: "Food",
      note: "Chai",
      date: "2026-12-15",
      method: "Cash",
      paidBy: "me",
      shares: [{ personId: "me", paise: 5000 }],
    },
  ];

  const settlements: Settlement[] = [
    {
      id: "s1",
      friendId: "aman",
      direction: "friendPaidMe",
      amountPaise: 10000,
      date: "2026-12-16",
    },
  ];

  it("matches exact balances, FIFO days pending, and December spending", () => {
    const ledgers = computeAllBalances(friends, expenses, settlements, today);
    const byId = Object.fromEntries(ledgers.map((l) => [l.friend.id, l]));

    // Aman owes me Rs 220, pending 12 days
    expect(byId.aman.netPaise).toBe(22000);
    expect(byId.aman.daysPending).toBe(12);
    expect(byId.aman.isOverdue).toBe(true);
    expect(byId.aman.unpaidItems).toEqual([
      {
        expenseId: "e1",
        label: "Dinner",
        date: "2026-12-05",
        originalPaise: 20000,
        remainingPaise: 10000,
      },
      {
        expenseId: "e3",
        label: "Auto",
        date: "2026-12-14",
        originalPaise: 12000,
        remainingPaise: 12000,
      },
    ]);

    // I owe Riya Rs 100, pending 5 days
    expect(byId.riya.netPaise).toBe(-10000);
    expect(byId.riya.daysPending).toBe(5);
    expect(byId.riya.isOverdue).toBe(false);

    // Kabir: Rs 0, not shown as pending
    expect(byId.kabir.netPaise).toBe(0);
    expect(byId.kabir.daysPending).toBe(0);

    // Pending summary
    expect(computePendingSummary(ledgers)).toEqual({
      toCollectPaise: 22000,
      toCollectCount: 1,
      toPayPaise: 10000,
      toPayCount: 1,
    });

    // My December spending: 200 + 300 + 120 + 50 = Rs 670
    expect(computeMonthSpendingPaise(expenses, 2026, 12)).toBe(67000);

    // UPI and Cash totals for expenses I paid in December
    expect(computeMonthlyPaidByMethod(expenses, today)).toEqual({
      upiPaise: 60000,
      cashPaise: 29000,
      totalPaidPaise: 89000,
    });
  });

  it("formats WhatsApp phone numbers and reminder message with and without UPI ID", () => {
    const amanLedger = computeFriendLedger(aman, expenses, settlements, today);
    const msgWithUpi = buildReminderMessage(aman, amanLedger, "siddharth@okaxis");
    expect(msgWithUpi).toBe(
      [
        "Hi Aman, a quick reminder that Rs 220 is pending.",
        "- Dinner, 5 Dec: Rs 100 left of Rs 200",
        "- Auto, 14 Dec: Rs 120",
        "UPI ID: siddharth@okaxis",
      ].join("\n"),
    );

    const msgWithoutUpi = buildReminderMessage(aman, amanLedger, "");
    expect(msgWithoutUpi).not.toContain("UPI ID:");

    expect(formatWhatsAppPhone("9876543210")).toBe("919876543210");
    expect(formatWhatsAppPhone("+91 98765 43210")).toBe("919876543210");
    expect(formatWhatsAppPhone("")).toBeNull();

    const urlWithPhone = buildWhatsAppUrl(aman, amanLedger, "siddharth@okaxis");
    expect(urlWithPhone).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent(msgWithUpi)}`,
    );

    const noPhoneFriend: Friend = { id: "x", name: "Neha" };
    const urlWithoutPhone = buildWhatsAppUrl(noPhoneFriend, amanLedger, "");
    expect(urlWithoutPhone.startsWith("https://wa.me/?text=")).toBe(true);
  });
});

describe("Section 8 monthly comparison test cases", () => {
  it("compares equal periods (1 to 17 Nov vs 1 to 17 Dec) and excludes 25 Nov", () => {
    const today = "2026-12-17";
    const expenses: Expense[] = [
      {
        id: "n1",
        amountPaise: 320000,
        category: "Food",
        note: "Nov mess",
        date: "2026-11-10",
        method: "UPI",
        paidBy: "me",
        shares: [{ personId: "me", paise: 320000 }],
      },
      {
        id: "n2",
        amountPaise: 150000,
        category: "Travel",
        note: "Nov bus",
        date: "2026-11-17",
        method: "Cash",
        paidBy: "me",
        shares: [{ personId: "me", paise: 150000 }],
      },
      {
        id: "n3-excluded",
        amountPaise: 500000,
        category: "Food",
        note: "Late Nov fest",
        date: "2026-11-25",
        method: "UPI",
        paidBy: "me",
        shares: [{ personId: "me", paise: 500000 }],
      },
      {
        id: "d1",
        amountPaise: 410000,
        category: "Food",
        note: "Dec food",
        date: "2026-12-12",
        method: "UPI",
        paidBy: "me",
        shares: [{ personId: "me", paise: 410000 }],
      },
      {
        id: "d2",
        amountPaise: 90000,
        category: "Travel",
        note: "Dec auto",
        date: "2026-12-17",
        method: "Cash",
        paidBy: "me",
        shares: [{ personId: "me", paise: 90000 }],
      },
      {
        id: "d3",
        amountPaise: 30000,
        category: "Study",
        note: "Books",
        date: "2026-12-03",
        method: "UPI",
        paidBy: "me",
        shares: [{ personId: "me", paise: 30000 }],
      },
    ];

    const report = computeMonthlyComparison(expenses, today);
    const byCategory = Object.fromEntries(report.rows.map((r) => [r.category, r]));

    expect(byCategory.Food.lastMonthPaise).toBe(320000);
    expect(byCategory.Food.thisMonthPaise).toBe(410000);
    expect(byCategory.Food.changeLabel).toBe("+Rs 900 (+28%)");

    expect(byCategory.Travel.lastMonthPaise).toBe(150000);
    expect(byCategory.Travel.thisMonthPaise).toBe(90000);
    expect(byCategory.Travel.changeLabel).toBe("-Rs 600 (-40%)");

    expect(byCategory.Study.lastMonthPaise).toBe(0);
    expect(byCategory.Study.thisMonthPaise).toBe(30000);
    expect(byCategory.Study.changeLabel).toBe("New");

    expect(report.totalLastMonthPaise).toBe(470000);
    expect(report.totalThisMonthPaise).toBe(530000);
    expect(report.totalChangeLabel).toBe("+Rs 600 (+13%)");
  });

  it("caps previous month at its last day when current day exceeds it", () => {
    const report = computeMonthlyComparison(
      [
        {
          id: "feb",
          amountPaise: 20000,
          category: "Food",
          note: "Feb 28",
          date: "2026-02-28",
          method: "Cash",
          paidBy: "me",
          shares: [{ personId: "me", paise: 20000 }],
        },
        {
          id: "mar",
          amountPaise: 30000,
          category: "Food",
          note: "Mar 31",
          date: "2026-03-31",
          method: "UPI",
          paidBy: "me",
          shares: [{ personId: "me", paise: 30000 }],
        },
      ],
      "2026-03-31",
    );

    expect(report.lastPeriodEndDay).toBe(28);
    expect(report.thisPeriodEndDay).toBe(31);
    expect(report.totalLastMonthPaise).toBe(20000);
    expect(report.totalThisMonthPaise).toBe(30000);
  });
});

describe("Demo data generator", () => {
  it("builds 4 friends, 2 months of expenses, and at least one friend pending > 7 days", () => {
    const today = "2026-12-17";
    const demo = buildDemoData(today);
    expect(demo.friends.length).toBe(4);
    const ledgers = computeAllBalances(demo.friends, demo.expenses, demo.settlements, today);
    expect(ledgers.some((l) => l.daysPending > 7 && l.netPaise !== 0)).toBe(true);
    const report = computeMonthlyComparison(demo.expenses, today);
    expect(report.totalLastMonthPaise).toBeGreaterThan(0);
    expect(report.totalThisMonthPaise).toBeGreaterThan(0);
  });
});
