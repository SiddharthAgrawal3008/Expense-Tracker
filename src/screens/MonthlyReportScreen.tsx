import type { MonthlyComparison, PaidMethodTotals } from "../lib/calculations";
import { formatRupees } from "../lib/money";

type MonthlyReportScreenProps = {
  comparison: MonthlyComparison;
  paidTotals: PaidMethodTotals;
};

function buildSummarySentence(comparison: MonthlyComparison): string {
  const { totalLastMonthPaise, totalThisMonthPaise, thisMonthLabel, lastMonthLabel } = comparison;
  if (totalThisMonthPaise === 0 && totalLastMonthPaise === 0) {
    return `No spending recorded yet for ${thisMonthLabel} or the same days of ${lastMonthLabel}.`;
  }
  if (totalLastMonthPaise === 0) {
    return `You spent ${formatRupees(totalThisMonthPaise)} so far in ${thisMonthLabel} (no spending recorded in the same period of ${lastMonthLabel}).`;
  }
  const diff = totalThisMonthPaise - totalLastMonthPaise;
  if (diff === 0) {
    return `Your spending of ${formatRupees(totalThisMonthPaise)} matches the same days of ${lastMonthLabel}.`;
  }
  const pct = Math.abs(Math.round((diff / totalLastMonthPaise) * 100));
  const direction = diff > 0 ? "up" : "down";
  return `You spent ${formatRupees(totalThisMonthPaise)} so far in ${thisMonthLabel}, ${direction} ${formatRupees(Math.abs(diff))} (${pct}%) compared to the same days in ${lastMonthLabel}.`;
}

export function MonthlyReportScreen({ comparison, paidTotals }: MonthlyReportScreenProps) {
  const summarySentence = buildSummarySentence(comparison);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Monthly spending report</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
            Days 1–{comparison.thisPeriodEndDay} vs 1–{comparison.lastPeriodEndDay}
          </span>
        </div>
        <p className="mt-2 text-sm text-slate-600">{summarySentence}</p>
      </section>

      {/* Category Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {comparison.rows.length === 0 ? (
          <p className="p-4 text-center text-sm text-slate-500">
            Add expenses to compare this month against last month.
          </p>
        ) : (
          <table className="w-full table-fixed text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="w-[30%] px-3 py-2.5 font-semibold">Category</th>
                <th className="w-[18%] px-1.5 py-2.5 text-right font-semibold">
                  {comparison.lastMonthLabel.split(" ")[0]}
                </th>
                <th className="w-[18%] px-1.5 py-2.5 text-right font-semibold">
                  {comparison.thisMonthLabel.split(" ")[0]}
                </th>
                <th className="w-[34%] px-3 py-2.5 text-right font-semibold">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparison.rows.map((row) => {
                const changeTone =
                  row.changeLabel === "New"
                    ? "text-sky-700"
                    : row.changePaise > 0
                      ? "text-rose-700"
                      : row.changePaise < 0
                        ? "text-emerald-700"
                        : "text-slate-600";

                return (
                  <tr key={row.category}>
                    <td className="truncate px-3 py-2.5 font-medium text-slate-800">
                      {row.category}
                    </td>
                    <td className="px-2 py-2.5 text-right text-slate-600">
                      {formatRupees(row.lastMonthPaise)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-medium text-slate-900">
                      {formatRupees(row.thisMonthPaise)}
                    </td>
                    <td className={`px-3 py-2.5 text-right font-semibold ${changeTone}`}>
                      {row.changeLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50 font-bold text-slate-900">
              <tr>
                <td className="px-3 py-3">Total</td>
                <td className="px-2 py-3 text-right">
                  {formatRupees(comparison.totalLastMonthPaise)}
                </td>
                <td className="px-2 py-3 text-right">
                  {formatRupees(comparison.totalThisMonthPaise)}
                </td>
                <td className="px-3 py-3 text-right">{comparison.totalChangeLabel}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </section>

      {/* UPI and Cash totals for expenses paid by user */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Paid by you in {comparison.thisMonthLabel}
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">UPI</p>
            <p className="mt-0.5 text-base font-bold text-slate-900">
              {formatRupees(paidTotals.upiPaise)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Cash</p>
            <p className="mt-0.5 text-base font-bold text-slate-900">
              {formatRupees(paidTotals.cashPaise)}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
