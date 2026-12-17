import type { AppData } from "../types";
import { addDays, daysInMonth, formatLocalDate, getPreviousMonth, parseLocalDate } from "./date";
import { splitEquallyPaise } from "./money";

export const STORAGE_KEY = "hostel_expense_calculator_v1";

export const EMPTY_APP_DATA: AppData = {
  friends: [],
  expenses: [],
  settlements: [],
  settings: {
    myName: "Siddharth",
    myUpiId: "",
  },
};

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(EMPTY_APP_DATA);
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      friends: Array.isArray(parsed.friends) ? parsed.friends : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
      settings: {
        myName: typeof parsed.settings?.myName === "string" ? parsed.settings.myName : "Siddharth",
        myUpiId: typeof parsed.settings?.myUpiId === "string" ? parsed.settings.myUpiId : "",
      },
    };
  } catch {
    return structuredClone(EMPTY_APP_DATA);
  }
}

export function saveAppData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function hasExistingData(data: AppData): boolean {
  return data.friends.length > 0 || data.expenses.length > 0 || data.settlements.length > 0;
}

/**
 * Generates realistic demo data relative to `today`:
 * - 4 friends (Aman, Riya, Kabir, Neha)
 * - 2 months of expenses (previous month + current month)
 * - At least one friend pending > 7 days
 */
export function buildDemoData(today: string): AppData {
  const { year, month, day } = parseLocalDate(today);
  const prev = getPreviousMonth(year, month);
  const prevMaxDay = daysInMonth(prev.year, prev.month);
  const prevDate = (d: number) => formatLocalDate(prev.year, prev.month, Math.min(d, prevMaxDay));
  const currDate = (d: number) => formatLocalDate(year, month, Math.min(d, day));

  const friends = [
    {
      id: "f-aman",
      name: "Aman",
      phone: "9876543210",
      lastRemindedAt: addDays(today, -2),
    },
    { id: "f-riya", name: "Riya", phone: "9811122233" },
    { id: "f-kabir", name: "Kabir", phone: "9822233344" },
    { id: "f-neha", name: "Neha" },
  ];

  const expenses = [
    // Previous month expenses (within equal period 1..min(day, prevMaxDay))
    {
      id: "e-prev-1",
      amountPaise: 320000,
      category: "Food",
      note: "Mess & canteen",
      date: prevDate(Math.max(1, Math.min(3, day))),
      method: "UPI" as const,
      paidBy: "me",
      shares: [{ personId: "me", paise: 320000 }],
    },
    {
      id: "e-prev-2",
      amountPaise: 150000,
      category: "Travel",
      note: "Train & auto",
      date: prevDate(Math.max(1, Math.min(8, day))),
      method: "Cash" as const,
      paidBy: "me",
      shares: [{ personId: "me", paise: 150000 }],
    },
    // Current month expenses + splits (Aman pending >= 12 days)
    {
      id: "e-curr-1",
      amountPaise: 60000,
      category: "Food",
      note: "Dinner",
      date: addDays(today, -12),
      method: "UPI" as const,
      paidBy: "me",
      shares: splitEquallyPaise(60000, ["me", "f-aman", "f-riya"]),
    },
    {
      id: "e-curr-2",
      amountPaise: 90000,
      category: "Groceries and snacks",
      note: "Groceries",
      date: addDays(today, -5),
      method: "UPI" as const,
      paidBy: "f-riya",
      shares: splitEquallyPaise(90000, ["me", "f-riya", "f-kabir"]),
    },
    {
      id: "e-curr-3",
      amountPaise: 24000,
      category: "Travel",
      note: "Auto",
      date: addDays(today, -3),
      method: "Cash" as const,
      paidBy: "me",
      shares: splitEquallyPaise(24000, ["me", "f-aman"]),
    },
    {
      id: "e-curr-4",
      amountPaise: 54000,
      category: "Fun",
      note: "Movie night",
      date: addDays(today, -9),
      method: "UPI" as const,
      paidBy: "me",
      shares: splitEquallyPaise(54000, ["me", "f-neha", "f-kabir"]),
    },
    {
      id: "e-curr-5",
      amountPaise: 30000,
      category: "Study",
      note: "Printouts & notes",
      date: currDate(day),
      method: "Cash" as const,
      paidBy: "me",
      shares: [{ personId: "me", paise: 30000 }],
    },
  ];

  const settlements = [
    {
      id: "s-1",
      friendId: "f-aman",
      direction: "friendPaidMe" as const,
      amountPaise: 10000,
      date: addDays(today, -1),
    },
  ];

  return {
    friends,
    expenses,
    settlements,
    settings: {
      myName: "Siddharth",
      myUpiId: "siddharth@okaxis",
    },
  };
}
