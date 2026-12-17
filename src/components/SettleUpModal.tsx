import { useEffect, useState } from "react";
import type { FriendLedger } from "../lib/calculations";
import { formatRupees, paiseToInputString, parseRupeesToPaise } from "../lib/money";

type SettleUpModalProps = {
  ledger: FriendLedger | null;
  today: string;
  onClose: () => void;
  onSubmit: (friendId: string, direction: "friendPaidMe" | "iPaidFriend", amountPaise: number, date: string) => void;
};

export function SettleUpModal({ ledger, today, onClose, onSubmit }: SettleUpModalProps) {
  const [amountInput, setAmountInput] = useState("");
  const [date, setDate] = useState(today);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ledger) {
      setAmountInput(paiseToInputString(Math.abs(ledger.netPaise)));
      setDate(today);
      setError("");
    }
  }, [ledger, today]);

  if (!ledger || ledger.netPaise === 0) return null;

  const friendOwesMe = ledger.netPaise > 0;
  const maxPaise = Math.abs(ledger.netPaise);
  const direction = friendOwesMe ? "friendPaidMe" : "iPaidFriend";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = parseRupeesToPaise(amountInput);
    if (paise <= 0) {
      setError("Enter an amount greater than Rs 0.");
      return;
    }
    if (paise > maxPaise) {
      setError(`Amount exceeds pending balance (${formatRupees(maxPaise)}).`);
      return;
    }
    onSubmit(ledger.friend.id, direction, paise, date);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settle-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
      >
        <h3 id="settle-modal-title" className="text-base font-semibold text-slate-900">
          Settle up with {ledger.friend.name}
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          {friendOwesMe
            ? `${ledger.friend.name} paid you (pending ${formatRupees(maxPaise)})`
            : `You paid ${ledger.friend.name} (pending ${formatRupees(maxPaise)})`}
        </p>

        <div className="mt-4">
          <label className="block text-xs font-medium text-slate-600" htmlFor="settle-amount">
            Amount (full or partial)
          </label>
          <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 focus-within:border-emerald-600 focus-within:bg-white">
            <span className="mr-2 text-base font-semibold text-slate-500">Rs</span>
            <input
              id="settle-amount"
              type="text"
              inputMode="decimal"
              autoFocus
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setError("");
              }}
              className="w-full bg-transparent text-lg font-semibold text-slate-900 outline-none"
              placeholder="0"
            />
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setAmountInput(paiseToInputString(maxPaise));
                setError("");
              }}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              Full ({formatRupees(maxPaise)})
            </button>
            {maxPaise >= 200 && (
              <button
                type="button"
                onClick={() => {
                  setAmountInput(paiseToInputString(Math.round(maxPaise / 2)));
                  setError("");
                }}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                Half ({formatRupees(Math.round(maxPaise / 2))})
              </button>
            )}
          </div>
        </div>

        <div className="mt-3">
          <label className="block text-xs font-medium text-slate-600" htmlFor="settle-date">
            Date
          </label>
          <input
            id="settle-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
          />
        </div>

        {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white active:bg-emerald-700"
          >
            Save settlement
          </button>
        </div>
      </form>
    </div>
  );
}
