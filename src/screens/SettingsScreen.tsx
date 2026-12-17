import { useEffect, useState } from "react";
import { Database, Trash2 } from "lucide-react";
import type { UserSettings } from "../types";
import { ConfirmDialog } from "../components/ConfirmDialog";

type SettingsScreenProps = {
  settings: UserSettings;
  hasData: boolean;
  onSaveSettings: (settings: UserSettings) => void;
  onLoadDemoData: () => void;
  onClearAllData: () => void;
};

export function SettingsScreen({
  settings,
  hasData,
  onSaveSettings,
  onLoadDemoData,
  onClearAllData,
}: SettingsScreenProps) {
  const [myName, setMyName] = useState(settings.myName);
  const [myUpiId, setMyUpiId] = useState(settings.myUpiId);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    setMyName(settings.myName);
    setMyUpiId(settings.myUpiId);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      myName: myName.trim() || "Me",
      myUpiId: myUpiId.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleDemoClick = () => {
    if (hasData) {
      setConfirmDemoOpen(true);
    } else {
      onLoadDemoData();
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSave}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <h2 className="text-base font-bold text-slate-900">Your details</h2>

        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="my-name">
            My name
          </label>
          <input
            id="my-name"
            type="text"
            value={myName}
            onChange={(e) => setMyName(e.target.value)}
            placeholder="Your name"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="my-upi">
            My UPI ID
          </label>
          <input
            id="my-upi"
            type="text"
            value={myUpiId}
            onChange={(e) => setMyUpiId(e.target.value)}
            placeholder="e.g. siddharth@okaxis"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Added to WhatsApp reminder messages when set. Leave blank to omit.
          </p>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white active:bg-slate-800"
        >
          {savedNotice ? "Saved!" : "Save settings"}
        </button>
      </form>

      {/* Demo & Reset */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Data controls</h2>
        <p className="text-xs text-slate-500">
          All expenses and balances stay locally on this device.
        </p>

        <button
          type="button"
          onClick={handleDemoClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 active:bg-emerald-100"
        >
          <Database className="h-4 w-4" />
          Load demo data
        </button>

        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 active:bg-rose-100"
        >
          <Trash2 className="h-4 w-4" />
          Clear all data
        </button>
      </section>

      <ConfirmDialog
        open={confirmDemoOpen}
        title="Load demo data?"
        description="This will replace your current friends, expenses, and settlements with sample hostel data."
        confirmLabel="Load demo"
        onConfirm={() => {
          onLoadDemoData();
          setConfirmDemoOpen(false);
        }}
        onCancel={() => setConfirmDemoOpen(false)}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all data?"
        description="This removes all friends, expenses, settlements, and your saved UPI ID from this phone."
        confirmLabel="Clear all"
        tone="danger"
        onConfirm={() => {
          onClearAllData();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
