import { ArrowRight } from 'lucide-react';
import type { RtAnalyticsSummary, RtJointRecord } from '../types/rt';
import { getEffectiveJointStatus } from '../utils/rtCalculations';

interface SummaryDashboardProps {
  summary: RtAnalyticsSummary;
  records: RtJointRecord[];
  onFilterRepairJoints: () => void;
  onEditJoint: (record: RtJointRecord) => void;
}

export function SummaryDashboard({
  summary,
  records,
  onFilterRepairJoints,
  onEditJoint,
}: SummaryDashboardProps) {
  const pendingRepairJoints = records.filter((r) => {
    const eff = getEffectiveJointStatus(r);
    return eff === 'REP' || eff === 'RSC';
  });

  const lineBreakdown = Array.from(
    records.reduce((acc, row) => {
      const key = row.lineNo.trim() || 'Lainnya';
      const entry = acc.get(key) ?? { lineNo: key, total: 0, accepted: 0, repair: 0, reshoot: 0 };
      entry.total += 1;
      const eff = getEffectiveJointStatus(row);
      if (eff === 'ACC') entry.accepted += 1;
      else if (eff === 'REP') entry.repair += 1;
      else if (eff === 'RSC') entry.reshoot += 1;
      acc.set(key, entry);
      return acc;
    }, new Map<string, { lineNo: string; total: number; accepted: number; repair: number; reshoot: number }>())
  ).map(([, value]) => value);

  return (
    <div className="space-y-6">
      {/* 4-column full-width KPI strip */}
      <section aria-label="Ringkasan Utama Radiography Test" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Joint Diuji</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 font-mono tabular-nums" data-testid="kpi-total-joints">
            {summary.original.total}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Total film terpakai: {summary.filmRecap.grandTotal} lembar
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">All Accepted (Kumulatif)</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-700 font-mono tabular-nums" data-testid="kpi-all-accepted">
            {summary.allAccepted}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Original ACC: {summary.original.accepted} · After Rep: {summary.allAccepted - summary.original.accepted}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Remaining Repair / Reshoot</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-amber-700 font-mono tabular-nums" data-testid="kpi-rem-repair">
            {summary.remainingRepair + summary.remainingReshoot}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Repair: {summary.remainingRepair} · Reshoot: {summary.remainingReshoot}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Overall Rate ACC</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 font-mono tabular-nums" data-testid="kpi-overall-rate">
            {summary.overallRateAcc.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Original Rate: {summary.original.rateAcc.toFixed(1)}%
          </p>
        </div>
      </section>

      {/* Main 2-column summary matrices matching the spreadsheet bottom tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Kesimpulan Data (Progres Rate)</h2>
              <p className="text-xs text-slate-500">Perhitungan otomatis tiap tahap pengujian RT</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Tahap Pengujian</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Accepted</th>
                  <th className="py-3 px-4 text-right">Repair</th>
                  <th className="py-3 px-4 text-right">Reshoot</th>
                  <th className="py-3 px-4 text-right">Rate ACC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-sans font-medium text-slate-900">Original</td>
                  <td className="py-3 px-4 text-right text-slate-900">{summary.original.total}</td>
                  <td className="py-3 px-4 text-right text-emerald-700 font-medium">{summary.original.accepted}</td>
                  <td className="py-3 px-4 text-right text-amber-700 font-medium">{summary.original.repair}</td>
                  <td className="py-3 px-4 text-right text-rose-700">{summary.original.reshoot}</td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900">
                    {summary.original.rateAcc.toFixed(1)}%
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-sans font-medium text-slate-900">After Rep 1 (R1)</td>
                  <td className="py-3 px-4 text-right text-slate-900">{summary.afterRep1.total}</td>
                  <td className="py-3 px-4 text-right text-emerald-700 font-medium">{summary.afterRep1.accepted}</td>
                  <td className="py-3 px-4 text-right text-amber-700 font-medium">{summary.afterRep1.repair}</td>
                  <td className="py-3 px-4 text-right text-rose-700">{summary.afterRep1.reshoot}</td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900">
                    {summary.afterRep1.rateAcc.toFixed(1)}%
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-sans font-medium text-slate-900">After Rep N (Rn)</td>
                  <td className="py-3 px-4 text-right text-slate-900">{summary.afterRepN.total}</td>
                  <td className="py-3 px-4 text-right text-emerald-700 font-medium">{summary.afterRepN.accepted}</td>
                  <td className="py-3 px-4 text-right text-amber-700 font-medium">{summary.afterRepN.repair}</td>
                  <td className="py-3 px-4 text-right text-rose-700">{summary.afterRepN.reshoot}</td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900">
                    {summary.afterRepN.rateAcc.toFixed(1)}%
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white font-mono tabular-nums text-xs">
                  <td className="py-3 px-4 font-sans font-semibold">Kumulatif Akhir</td>
                  <td className="py-3 px-4 text-right">{summary.original.total}</td>
                  <td className="py-3 px-4 text-right font-semibold">{summary.allAccepted}</td>
                  <td className="py-3 px-4 text-right font-semibold">{summary.remainingRepair}</td>
                  <td className="py-3 px-4 text-right font-semibold">{summary.remainingReshoot}</td>
                  <td className="py-3 px-4 text-right font-semibold">{summary.overallRateAcc.toFixed(1)}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Rekap Film</h2>
            <p className="text-xs text-slate-500">Pemakaian film ukuran 4x10&quot; dan 4x15&quot;</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kategori Film</th>
                  <th className="py-3 px-4 text-right">4X10&quot;</th>
                  <th className="py-3 px-4 text-right">4X15&quot;</th>
                  <th className="py-3 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-sans font-medium text-slate-900">Original</td>
                  <td className="py-3 px-4 text-right text-slate-900">{summary.filmRecap.original4x10}</td>
                  <td className="py-3 px-4 text-right text-slate-900">{summary.filmRecap.original4x15}</td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900">{summary.filmRecap.originalTotal}</td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-sans font-medium text-slate-900">AfterRep</td>
                  <td className="py-3 px-4 text-right text-slate-900">{summary.filmRecap.afterRep4x10}</td>
                  <td className="py-3 px-4 text-right text-slate-900">{summary.filmRecap.afterRep4x15}</td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900">{summary.filmRecap.afterRepTotal}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 border-t border-slate-200 font-mono tabular-nums font-semibold text-slate-900">
                  <td className="py-3 px-4 font-sans">Total Film</td>
                  <td className="py-3 px-4 text-right">{summary.filmRecap.total4x10}</td>
                  <td className="py-3 px-4 text-right">{summary.filmRecap.total4x15}</td>
                  <td className="py-3 px-4 text-right">{summary.filmRecap.grandTotal}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>

      {/* Welder Performance & Pending Repair Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Performa Welder & Line No.</h2>
            <p className="text-xs text-slate-500">Ringkasan kelulusan per stamp welder dan line</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Welder / Line</th>
                  <th className="py-2.5 px-4 text-right">Joint</th>
                  <th className="py-2.5 px-4 text-right">ACC</th>
                  <th className="py-2.5 px-4 text-right">Pending</th>
                  <th className="py-2.5 px-4 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {summary.byWelder.map((w) => (
                  <tr key={w.welderStamp} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-900">
                      Welder {w.welderStamp}
                    </td>
                    <td className="py-2.5 px-4 text-right">{w.totalJoints}</td>
                    <td className="py-2.5 px-4 text-right text-emerald-700">{w.finalAcc}</td>
                    <td className="py-2.5 px-4 text-right text-amber-700">{w.pendingRepair}</td>
                    <td className="py-2.5 px-4 text-right font-semibold">{w.finalPassRate.toFixed(1)}%</td>
                  </tr>
                ))}
                {lineBreakdown.map((l) => (
                  <tr key={l.lineNo} className="bg-slate-50/50 hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-sans text-slate-700">Line · {l.lineNo}</td>
                    <td className="py-2.5 px-4 text-right">{l.total}</td>
                    <td className="py-2.5 px-4 text-right text-emerald-700">{l.accepted}</td>
                    <td className="py-2.5 px-4 text-right text-amber-700">{l.repair + l.reshoot}</td>
                    <td className="py-2.5 px-4 text-right font-semibold">
                      {l.total > 0 ? ((l.accepted / l.total) * 100).toFixed(1) : '0.0'}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Antrean Repair / Reshoot</h2>
              <p className="text-xs text-slate-500">Joint yang menunggu uji ulang (AfterRep R1 / Rn)</p>
            </div>
            {pendingRepairJoints.length > 0 && (
              <button
                type="button"
                onClick={onFilterRepairJoints}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:underline whitespace-nowrap shrink-0"
              >
                Lihat di Tabel
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {pendingRepairJoints.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              Seluruh joint saat ini berstatus Accepted (ACC). Tidak ada antrean repair.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">No</th>
                    <th className="py-2.5 px-4">Joint</th>
                    <th className="py-2.5 px-4">Report No.</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {pendingRepairJoints.map((row) => {
                    const eff = getEffectiveJointStatus(row);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums">{row.no}</td>
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          {row.jointNumber}
                          {row.lineNo ? (
                            <>
                              <span aria-hidden="true" className="mx-1.5 text-slate-300 font-normal">
                                ·
                              </span>
                              <span className="text-xs font-normal text-slate-500">{row.lineNo}</span>
                            </>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-600">{row.reportNumber}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`text-xs font-bold ${
                              eff === 'RSC' ? 'text-rose-700' : 'text-amber-700'
                            }`}
                          >
                            {eff}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onEditJoint(row)}
                            className="text-xs font-semibold text-slate-900 hover:underline whitespace-nowrap"
                          >
                            Update R1/Rn
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
