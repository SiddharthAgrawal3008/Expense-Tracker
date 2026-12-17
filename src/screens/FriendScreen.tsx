import { ArrowLeft, MessageCircle } from "lucide-react";
import type { Expense, Settlement } from "../types";
import { buildReminderMessage, type FriendLedger } from "../lib/calculations";
import { formatLastReminded, formatShortDate } from "../lib/date";
import { formatRupees } from "../lib/money";

type FriendScreenProps = {
  ledger: FriendLedger;
  expenses: Expense[];
  settlements: Settlement[];
  myUpiId: string;
  today: string;
  onBack: () => void;
  onRemind: (ledger: FriendLedger) => void;
  onSettleUp: (ledger: FriendLedger) => void;
};

type ActivityRow =
  | {
      kind: "expense";
      id: string;
      date: string;
      title: string;
      subtitle: string;
      impactLabel: string;
      positive: boolean;
    }
  | {
      kind: "settlement";
      id: string;
      date: string;
      title: string;
      subtitle: string;
      impactLabel: string;
      positive: boolean;
    };

export function FriendScreen({
  ledger,
  expenses,
  settlements,
  myUpiId,
  today,
  onBack,
  onRemind,
  onSettleUp,
}: FriendScreenProps) {
  const { friend, netPaise, daysPending, isOverdue, unpaidItems } = ledger;
  const theyOweYou = netPaise > 0;
  const youOweThem = netPaise < 0;
  const remindedLabel = formatLastReminded(friend.lastRemindedAt, today);

  const activity: ActivityRow[] = [];

  for (const exp of expenses) {
    const label = exp.note.trim() || exp.category;
    if (exp.paidBy === "me") {
      const friendShare = exp.shares.find((s) => s.personId === friend.id)?.paise ?? 0;
      if (friendShare > 0) {
        activity.push({
          kind: "expense",
          id: exp.id,
          date: exp.date,
          title: label,
          subtitle: `You paid ${formatRupees(exp.amountPaise)} · ${exp.method}`,
          impactLabel: `+${formatRupees(friendShare)}`,
          positive: true,
        });
      }
    } else if (exp.paidBy === friend.id) {
      const myShare = exp.shares.find((s) => s.personId === "me")?.paise ?? 0;
      if (myShare > 0) {
        activity.push({
          kind: "expense",
          id: exp.id,
          date: exp.date,
          title: label,
          subtitle: `${friend.name} paid ${formatRupees(exp.amountPaise)} · ${exp.method}`,
          impactLabel: `-${formatRupees(myShare)}`,
          positive: false,
        });
      }
    }
  }

  for (const s of settlements) {
    if (s.friendId !== friend.id) continue;
    const friendPaid = s.direction === "friendPaidMe";
    activity.push({
      kind: "settlement",
      id: s.id,
      date: s.date,
      title: friendPaid ? `${friend.name} paid you` : `You paid ${friend.name}`,
      subtitle: "Settlement",
      impactLabel: formatRupees(s.amountPaise),
      positive: friendPaid,
    });
  }

  activity.sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      {/* Net Balance Card */}
      <section
        className={`rounded-2xl border p-4 shadow-sm ${
          isOverdue ? "border-amber-300 bg-amber-50/50" : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{friend.name}</h2>
            <p className="text-xs text-slate-500">
              {friend.phone ? friend.phone : "No phone number — WhatsApp lets you pick a contact"}
            </p>
          </div>
          {netPaise !== 0 && (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                isOverdue ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"
              }`}
            >
              {daysPending === 0
                ? "Today"
                : daysPending === 1
                  ? "1 day pending"
                  : `${daysPending} days pending`}
            </span>
          )}
        </div>

        <div className="mt-3">
          {theyOweYou && (
            <p className="text-xl font-bold text-emerald-700">
              {friend.name} owes you {formatRupees(netPaise)}
            </p>
          )}
          {youOweThem && (
            <p className="text-xl font-bold text-rose-700">
              You owe {friend.name} {formatRupees(Math.abs(netPaise))}
            </p>
          )}
          {netPaise === 0 && (
            <p className="text-lg font-semibold text-slate-600">All settled up</p>
          )}
          {remindedLabel && <p className="mt-1 text-xs text-slate-500">{remindedLabel}</p>}
        </div>

        {netPaise !== 0 && (
          <div className="mt-4 flex gap-2.5">
            {theyOweYou && (
              <button
                type="button"
                onClick={() => onRemind(ledger)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white active:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Remind on WhatsApp
              </button>
            )}
            <button
              type="button"
              onClick={() => onSettleUp(ledger)}
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 active:bg-slate-50"
            >
              Settle up
            </button>
          </div>
        )}
      </section>

      {/* Unpaid breakdown & WhatsApp message preview */}
      {unpaidItems.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Open items ({theyOweYou ? "to collect" : "to pay"})
          </h3>
          <ul className="mt-2.5 divide-y divide-slate-100">
            {unpaidItems.map((item) => (
              <li key={item.expenseId} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{formatShortDate(item.date)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900">
                    {formatRupees(item.remainingPaise)}
                  </p>
                  {item.remainingPaise < item.originalPaise && (
                    <p className="text-[11px] text-slate-500">
                      of {formatRupees(item.originalPaise)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {theyOweYou && (
            <div className="mt-3 rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">WhatsApp message preview</p>
              <pre className="mt-1 whitespace-pre-wrap font-sans text-xs text-slate-700">
                {buildReminderMessage(friend, ledger, myUpiId)}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* Full history */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Expense & settlement history
        </h3>
        {activity.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No shared expenses with {friend.name} yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {activity.map((row) => (
              <li key={`${row.kind}-${row.id}`} className="flex items-center justify-between py-2.5">
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-medium text-slate-900">{row.title}</p>
                  <p className="text-xs text-slate-500">
                    {formatShortDate(row.date)} · {row.subtitle}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-sm font-semibold ${
                    row.kind === "settlement"
                      ? "text-slate-600"
                      : row.positive
                        ? "text-emerald-700"
                        : "text-rose-700"
                  }`}
                >
                  {row.kind === "settlement" ? `Settled ${row.impactLabel}` : row.impactLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
