import { useEffect, useMemo, useState } from "react";
import { BarChart3, Home, PlusCircle, Settings } from "lucide-react";
import type { AppData, Expense, Friend, UserSettings } from "./types";
import {
  buildWhatsAppUrl,
  computeAllBalances,
  computeMonthSpendingPaise,
  computeMonthlyComparison,
  computeMonthlyPaidByMethod,
  computePendingSummary,
  type FriendLedger,
} from "./lib/calculations";
import { getTodayLocalDate, parseLocalDate } from "./lib/date";
import {
  EMPTY_APP_DATA,
  buildDemoData,
  hasExistingData,
  loadAppData,
  saveAppData,
} from "./lib/storage";
import { HomeScreen } from "./screens/HomeScreen";
import { AddExpenseScreen } from "./screens/AddExpenseScreen";
import { FriendScreen } from "./screens/FriendScreen";
import { MonthlyReportScreen } from "./screens/MonthlyReportScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { SettleUpModal } from "./components/SettleUpModal";

type Screen =
  | { name: "home" }
  | { name: "add" }
  | { name: "friend"; friendId: string }
  | { name: "report" }
  | { name: "settings" };

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [settleTargetId, setSettleTargetId] = useState<string | null>(null);

  const today = getTodayLocalDate();

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const ledgers = useMemo(
    () => computeAllBalances(data.friends, data.expenses, data.settlements, today),
    [data.friends, data.expenses, data.settlements, today],
  );

  const summary = useMemo(() => computePendingSummary(ledgers), [ledgers]);

  const { year: thisYear, month: thisMonth } = parseLocalDate(today);
  const thisMonthSpendingPaise = useMemo(
    () => computeMonthSpendingPaise(data.expenses, thisYear, thisMonth),
    [data.expenses, thisYear, thisMonth],
  );

  const monthlyComparison = useMemo(
    () => computeMonthlyComparison(data.expenses, today),
    [data.expenses, today],
  );

  const monthlyPaidTotals = useMemo(
    () => computeMonthlyPaidByMethod(data.expenses, today),
    [data.expenses, today],
  );

  const activeFriendLedger =
    screen.name === "friend"
      ? ledgers.find((l) => l.friend.id === screen.friendId) ?? null
      : null;

  const settleTargetLedger = settleTargetId
    ? ledgers.find((l) => l.friend.id === settleTargetId) ?? null
    : null;

  const handleAddFriend = (name: string, phone?: string): Friend => {
    const newFriend: Friend = {
      id: createId("f"),
      name,
      ...(phone ? { phone } : {}),
    };
    setData((prev) => ({
      ...prev,
      friends: [...prev.friends, newFriend],
    }));
    return newFriend;
  };

  const handleSaveExpense = (expenseInput: Omit<Expense, "id">) => {
    const newExpense: Expense = {
      ...expenseInput,
      id: createId("e"),
    };
    setData((prev) => ({
      ...prev,
      expenses: [...prev.expenses, newExpense],
    }));
    setScreen({ name: "home" });
  };

  const handleRemind = (ledger: FriendLedger) => {
    const url = buildWhatsAppUrl(ledger.friend, ledger, data.settings.myUpiId);
    setData((prev) => ({
      ...prev,
      friends: prev.friends.map((f) =>
        f.id === ledger.friend.id ? { ...f, lastRemindedAt: today } : f,
      ),
    }));
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleSettleSubmit = (
    friendId: string,
    direction: "friendPaidMe" | "iPaidFriend",
    amountPaise: number,
    date: string,
  ) => {
    setData((prev) => ({
      ...prev,
      settlements: [
        ...prev.settlements,
        {
          id: createId("s"),
          friendId,
          direction,
          amountPaise,
          date,
        },
      ],
    }));
  };

  const handleSaveSettings = (settings: UserSettings) => {
    setData((prev) => ({ ...prev, settings }));
  };

  const handleLoadDemoData = () => {
    setData(buildDemoData(today));
    setScreen({ name: "home" });
  };

  const handleClearAllData = () => {
    setData(structuredClone(EMPTY_APP_DATA));
    setScreen({ name: "home" });
  };

  const headerTitle =
    screen.name === "add"
      ? "Add expense"
      : screen.name === "friend"
        ? activeFriendLedger?.friend.name ?? "Friend"
        : screen.name === "report"
          ? "Monthly report"
          : screen.name === "settings"
            ? "Settings"
            : "Hostel Split";

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold tracking-tight text-slate-900">{headerTitle}</h1>
          <span className="text-xs font-medium text-slate-500">{data.settings.myName}</span>
        </div>
      </header>

      <main className="flex-1 px-4 pb-24 pt-4">
        {screen.name === "home" && (
          <HomeScreen
            ledgers={ledgers}
            summary={summary}
            thisMonthSpendingPaise={thisMonthSpendingPaise}
            today={today}
            hasAnyData={hasExistingData(data)}
            onAddExpense={() => setScreen({ name: "add" })}
            onOpenFriend={(friendId) => setScreen({ name: "friend", friendId })}
            onRemind={handleRemind}
            onSettleUp={(ledger) => setSettleTargetId(ledger.friend.id)}
            onOpenReport={() => setScreen({ name: "report" })}
            onOpenSettings={() => setScreen({ name: "settings" })}
          />
        )}

        {screen.name === "add" && (
          <AddExpenseScreen
            friends={data.friends}
            today={today}
            onAddFriend={handleAddFriend}
            onSaveExpense={handleSaveExpense}
            onCancel={() => setScreen({ name: "home" })}
          />
        )}

        {screen.name === "friend" && activeFriendLedger && (
          <FriendScreen
            ledger={activeFriendLedger}
            expenses={data.expenses}
            settlements={data.settlements}
            myUpiId={data.settings.myUpiId}
            today={today}
            onBack={() => setScreen({ name: "home" })}
            onRemind={handleRemind}
            onSettleUp={(ledger) => setSettleTargetId(ledger.friend.id)}
          />
        )}

        {screen.name === "report" && (
          <MonthlyReportScreen
            comparison={monthlyComparison}
            paidTotals={monthlyPaidTotals}
          />
        )}

        {screen.name === "settings" && (
          <SettingsScreen
            settings={data.settings}
            hasData={hasExistingData(data)}
            onSaveSettings={handleSaveSettings}
            onLoadDemoData={handleLoadDemoData}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav
        aria-label="Primary"
        className="fixed bottom-0 left-0 right-0 z-30 mx-auto max-w-md border-t border-slate-200 bg-white/95 backdrop-blur"
      >
        <div className="grid grid-cols-4">
          <button
            type="button"
            onClick={() => setScreen({ name: "home" })}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
              screen.name === "home" || screen.name === "friend"
                ? "text-emerald-700"
                : "text-slate-500"
            }`}
          >
            <Home className="h-5 w-5" />
            Home
          </button>

          <button
            type="button"
            onClick={() => setScreen({ name: "add" })}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
              screen.name === "add" ? "text-emerald-700" : "text-slate-500"
            }`}
          >
            <PlusCircle className="h-5 w-5" />
            Add
          </button>

          <button
            type="button"
            onClick={() => setScreen({ name: "report" })}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
              screen.name === "report" ? "text-emerald-700" : "text-slate-500"
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            Report
          </button>

          <button
            type="button"
            onClick={() => setScreen({ name: "settings" })}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
              screen.name === "settings" ? "text-emerald-700" : "text-slate-500"
            }`}
          >
            <Settings className="h-5 w-5" />
            Settings
          </button>
        </div>
      </nav>

      <SettleUpModal
        ledger={settleTargetLedger}
        today={today}
        onClose={() => setSettleTargetId(null)}
        onSubmit={handleSettleSubmit}
      />
    </div>
  );
}
