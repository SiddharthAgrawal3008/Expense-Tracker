import { AlertTriangle, ArrowRight, MessageCircle, Plus, Wallet } from "lucide-react";
import type { FriendLedger, PendingSummary } from "../lib/calculations";
import { formatLastReminded } from "../lib/date";
import { formatRupees } from "../lib/money";

type HomeScreenProps = {
  ledgers: FriendLedger[];
  summary: PendingSummary;
  thisMonthSpendingPaise: number;
  today: string;
  hasAnyData: boolean;
  onAddExpense: () => void;
  onOpenFriend: (friendId: string) => void;
  onRemind: (ledger: FriendLedger) => void;
  onSettleUp: (ledger: FriendLedger) => void;
  onOpenReport: () => void;
  onOpenSettings: () => void;
};

function pluralFriends(count: number): string {
  return count === 1 ? "1 friend" : `${count} friends`;
}

export function HomeScreen({
  ledgers,
  summary,
  thisMonthSpendingPaise,
  today,
  hasAnyData,
  onAddExpense,
  onOpenFriend,
  onRemind,
  onSettleUp,
  onOpenReport,
  onOpenSettings,
}: HomeScreenProps) {
  const pendingLedgers = ledgers.filter((l) => l.netPaise !== 0);

  return (
    <div className="space-y-4">
      {/* Pending alerts panel at the top */}
      <section className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Pending right now
        </p>

        {pendingLedgers.length === 0 ? (
          <div className="mt-2">
            <p className="text-base font-semibold text-emerald-300">
              {hasAnyData ? "All settled up!" : "No pending balances yet"}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              {hasAnyData
                ? "Nobody owes you and you owe nobody."
                : "Add an expense below, or load demo data in Settings to try it out."}
            </p>
            {!hasAnyData && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-emerald-300"
              >
                Open Settings to load demo data
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between rounded-xl bg-emerald-950/60 px-3 py-2.5 ring-1 ring-emerald-500/30">
              <span className="text-sm font-medium text-emerald-100">
                {summary.toCollectCount > 0
                  ? `${formatRupees(summary.toCollectPaise)} to collect from ${pluralFriends(summary.toCollectCount)}`
                  : "Rs 0 to collect"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-amber-950/50 px-3 py-2.5 ring-1 ring-amber-500/30">
              <span className="text-sm font-medium text-amber-100">
                {summary.toPayCount > 0
                  ? `${formatRupees(summary.toPayPaise)} to pay to ${pluralFriends(summary.toPayCount)}`
                  : "Rs 0 to pay"}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Large Add Expense CTA */}
      <button
        type="button"
        onClick={onAddExpense}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-4 text-base font-semibold text-white shadow-sm active:bg-emerald-700"
      >
        <Plus className="h-5 w-5" />
        Add expense
      </button>

      {/* One row per friend with a balance */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Friend balances</h2>
          {pendingLedgers.some((l) => l.isOverdue) && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
              <AlertTriangle className="h-3 w-3" />
              7+ days highlighted
            </span>
          )}
        </div>

        {pendingLedgers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
            Friends with an open balance will appear here.
          </div>
        ) : (
          <div className="space-y-2">
            {pendingLedgers.map((ledger) => {
              const theyOweYou = ledger.netPaise > 0;
              const remindedLabel = formatLastReminded(ledger.friend.lastRemindedAt, today);
              const daysLabel =
                ledger.daysPending === 0
                  ? "Today"
                  : ledger.daysPending === 1
                    ? "1 day pending"
                    : `${ledger.daysPending} days pending`;

              return (
                <div
                  key={ledger.friend.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border bg-white p-3.5 shadow-sm ${
                    ledger.isOverdue
                      ? "border-amber-300 bg-amber-50/40"
                      : "border-slate-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenFriend(ledger.friend.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="truncate text-base font-semibold text-slate-900">
                        {ledger.friend.name}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          ledger.isOverdue
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {daysLabel}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-sm font-medium ${
                        theyOweYou ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {theyOweYou
                        ? `Owes you ${formatRupees(ledger.netPaise)}`
                        : `You owe ${formatRupees(Math.abs(ledger.netPaise))}`}
                    </p>
                    {remindedLabel && (
                      <p className="mt-0.5 text-[11px] text-slate-500">{remindedLabel}</p>
                    )}
                  </button>

                  {theyOweYou ? (
                    <button
                      type="button"
                      onClick={() => onRemind(ledger)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white active:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Remind
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSettleUp(ledger)}
                      className="shrink-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 active:bg-slate-50"
                    >
                      Settle up
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* This month's spending */}
      <button
        type="button"
        onClick={onOpenReport}
        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm active:bg-slate-50"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">This month&apos;s spending</p>
            <p className="text-lg font-bold text-slate-900">
              {formatRupees(thisMonthSpendingPaise)}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
          Report
          <ArrowRight className="h-4 w-4" />
        </span>
      </button>
    </div>
  );
}
