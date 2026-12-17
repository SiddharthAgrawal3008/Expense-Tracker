import { useState } from "react";
import { Check, UserPlus } from "lucide-react";
import { CATEGORIES, type Expense, type Friend, type PaymentMethod } from "../types";
import { formatRupees, parseRupeesToPaise, splitEquallyPaise } from "../lib/money";

type AddExpenseScreenProps = {
  friends: Friend[];
  today: string;
  onAddFriend: (name: string, phone?: string) => Friend;
  onSaveExpense: (expense: Omit<Expense, "id">) => void;
  onCancel: () => void;
};

export function AddExpenseScreen({
  friends,
  today,
  onAddFriend,
  onSaveExpense,
  onCancel,
}: AddExpenseScreenProps) {
  const [amountInput, setAmountInput] = useState("");
  const [category, setCategory] = useState<string>("Food");
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [paidBy, setPaidBy] = useState<string>("me");
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(["me"]);
  const [date, setDate] = useState<string>(today);
  const [note, setNote] = useState<string>("");
  const [error, setError] = useState<string>("");

  // Inline friend form
  const [showNewFriend, setShowNewFriend] = useState(false);
  const [newFriendName, setNewFriendName] = useState("");
  const [newFriendPhone, setNewFriendPhone] = useState("");
  const [friendError, setFriendError] = useState("");

  const amountPaise = parseRupeesToPaise(amountInput);

  const toggleParticipant = (personId: string) => {
    setSelectedParticipants((prev) => {
      if (prev.includes(personId)) {
        if (prev.length === 1) return prev; // Keep at least 1 person in split
        return prev.filter((id) => id !== personId);
      }
      return [...prev, personId];
    });
    setError("");
  };

  const handlePaidByChange = (newPaidBy: string) => {
    setPaidBy(newPaidBy);
    // Ensure the payer is selectable and default to including them if not already in split
    if (newPaidBy !== "me" && !selectedParticipants.includes(newPaidBy)) {
      setSelectedParticipants((prev) => [...prev, newPaidBy]);
    }
  };

  const handleCreateFriend = () => {
    const trimmedName = newFriendName.trim();
    if (!trimmedName) {
      setFriendError("Enter a friend's name.");
      return;
    }
    const created = onAddFriend(trimmedName, newFriendPhone.trim() || undefined);
    setSelectedParticipants((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
    setNewFriendName("");
    setNewFriendPhone("");
    setFriendError("");
    setShowNewFriend(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountPaise <= 0) {
      setError("Enter an amount greater than Rs 0.");
      return;
    }
    if (selectedParticipants.length === 0) {
      setError("Select at least one person to split with.");
      return;
    }

    const shares = splitEquallyPaise(amountPaise, selectedParticipants);
    onSaveExpense({
      amountPaise,
      category,
      note: note.trim(),
      date: date || today,
      method,
      paidBy,
      shares,
    });
  };

  const perHeadPreview =
    amountPaise > 0 && selectedParticipants.length > 1
      ? splitEquallyPaise(amountPaise, selectedParticipants)[0]?.paise ?? 0
      : 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Amount input (auto-focused with numeric keypad) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="block text-xs font-medium text-slate-500" htmlFor="expense-amount">
          Amount
        </label>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-400">Rs</span>
          <input
            id="expense-amount"
            type="text"
            inputMode="decimal"
            autoFocus
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value);
              setError("");
            }}
            placeholder="0"
            className="w-full bg-transparent text-3xl font-bold tracking-tight text-slate-900 outline-none placeholder:text-slate-300"
          />
        </div>
        {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
      </div>

      {/* UPI or Cash toggle */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <p className="text-xs font-medium text-slate-500">Payment method</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["UPI", "Cash"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                method === m
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Category chips */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <p className="text-xs font-medium text-slate-500">Category</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Paid by + Split equally */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div>
          <label className="block text-xs font-medium text-slate-500" htmlFor="paid-by">
            Paid by
          </label>
          <select
            id="paid-by"
            value={paidBy}
            onChange={(e) => handlePaidByChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-emerald-600"
          >
            <option value="me">Me</option>
            {friends.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Split equally with</p>
            <button
              type="button"
              onClick={() => setShowNewFriend((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add friend
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => toggleParticipant("me")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ${
                selectedParticipants.includes("me")
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {selectedParticipants.includes("me") && <Check className="h-3 w-3" />}
              Me
            </button>

            {friends.map((f) => {
              const selected = selectedParticipants.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleParticipant(f.id)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ${
                    selected
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {selected && <Check className="h-3 w-3" />}
                  {f.name}
                </button>
              );
            })}
          </div>

          {perHeadPreview > 0 && (
            <p className="mt-2 text-xs text-slate-600">
              Split {selectedParticipants.length} ways · ~{formatRupees(perHeadPreview)} each
            </p>
          )}
          {selectedParticipants.length === 1 && selectedParticipants[0] === "me" && (
            <p className="mt-2 text-xs text-slate-500">No split (only you)</p>
          )}

          {showNewFriend && (
            <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-700">New friend</p>
              <input
                type="text"
                value={newFriendName}
                onChange={(e) => {
                  setNewFriendName(e.target.value);
                  setFriendError("");
                }}
                placeholder="Friend's name *"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
              <input
                type="tel"
                inputMode="tel"
                value={newFriendPhone}
                onChange={(e) => setNewFriendPhone(e.target.value)}
                placeholder="WhatsApp number (optional, 10 digits)"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
              {friendError && <p className="text-xs text-rose-600">{friendError}</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewFriend(false)}
                  className="flex-1 rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateFriend}
                  className="flex-1 rounded-lg bg-slate-900 py-1.5 text-xs font-semibold text-white"
                >
                  Save friend
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Date and Note */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div>
          <label className="block text-xs font-medium text-slate-500" htmlFor="expense-note">
            Note
          </label>
          <input
            id="expense-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Dinner, Chai, Auto"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500" htmlFor="expense-date">
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>
      </div>

      {/* Save / Cancel */}
      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-2xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm active:bg-emerald-700"
        >
          Save expense
        </button>
      </div>
    </form>
  );
}
