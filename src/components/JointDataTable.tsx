import { useRef, useState } from 'react';
import { ExternalLink, Pencil, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import type { RtJointRecord, RtRemarkStatus } from '../types/rt';
import { getEffectiveJointStatus } from '../utils/rtCalculations';

export type TableStatusFilter = 'ALL' | 'ACC' | 'REP' | 'RSC' | 'PENDING_R1';

interface JointDataTableProps {
  records: RtJointRecord[];
  statusFilter: TableStatusFilter;
  onStatusFilterChange: (next: TableStatusFilter) => void;
  onEdit: (record: RtJointRecord) => void;
  onDelete: (id: string) => void;
  onImportCsvText: (csvText: string) => void;
  onResetToSeed: () => void;
  onAddNew: () => void;
}

function renderStatusText(status: RtRemarkStatus) {
  if (!status) return <span className="text-slate-300">—</span>;
  if (status === 'ACC') return <span className="font-bold text-emerald-700">ACC</span>;
  if (status === 'REP') return <span className="font-bold text-amber-700">REP</span>;
  return <span className="font-bold text-rose-700">RSC</span>;
}

function numCell(n: number) {
  return n > 0 ? <span className="text-slate-900 font-medium">{n}</span> : <span className="text-slate-300">·</span>;
}

export function JointDataTable({
  records,
  statusFilter,
  onStatusFilterChange,
  onEdit,
  onDelete,
  onImportCsvText,
  onResetToSeed,
  onAddNew,
}: JointDataTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [lineFilter, setLineFilter] = useState('ALL');
  const [reportFilter, setReportFilter] = useState('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const uniqueLines = Array.from(new Set(records.map((r) => r.lineNo.trim()).filter(Boolean))).sort();
  const uniqueReports = Array.from(new Set(records.map((r) => r.reportNumber.trim()).filter(Boolean))).sort();

  const filtered = records.filter((row) => {
    const eff = getEffectiveJointStatus(row);
    if (statusFilter === 'ACC' && eff !== 'ACC') return false;
    if (statusFilter === 'REP' && row.remarksOriginal !== 'REP' && eff !== 'REP') return false;
    if (statusFilter === 'RSC' && row.remarksOriginal !== 'RSC' && eff !== 'RSC') return false;
    if (statusFilter === 'PENDING_R1' && (eff === 'ACC' || eff === '')) return false;

    if (lineFilter !== 'ALL' && row.lineNo.trim() !== lineFilter) return false;
    if (reportFilter !== 'ALL' && row.reportNumber.trim() !== reportFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = `${row.no} ${row.date} ${row.reportNumber} ${row.lineNo} ${row.jointNumber} ${row.welderStamp} ${row.idNoKp}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportCsvText(text);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented status filter */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Filter status joint">
            {(
              [
                { id: 'ALL', label: `Semua (${records.length})` },
                { id: 'ACC', label: 'ACC' },
                { id: 'REP', label: 'REP' },
                { id: 'RSC', label: 'RSC' },
                { id: 'PENDING_R1', label: 'Pending R1/Rn' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onStatusFilterChange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Import & Reset controls */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Pilih file CSV Summary Radiography Test"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Impor CSV
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Seed
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-xs">
                <span className="text-amber-900 font-medium">Reset ke 46 data awal?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetToSeed();
                    setConfirmReset(false);
                  }}
                  className="px-2 py-0.5 font-semibold text-white bg-slate-900 rounded hover:bg-slate-800"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 font-medium text-slate-700 hover:text-slate-900"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="relative block sm:col-span-2">
            <span className="sr-only">Cari joint, report number, atau welder</span>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Joint (J. 14), Report Number, Welder, atau Tanggal..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </label>

          <label className="block">
            <span className="sr-only">Filter Line No.</span>
            <select
              value={lineFilter}
              onChange={(e) => setLineFilter(e.target.value)}
              aria-label="Filter Line No."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            >
              <option value="ALL">Semua Line No.</option>
              {uniqueLines.map((line) => (
                <option key={line} value={line}>
                  {line}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="sr-only">Filter Report Number</span>
            <select
              value={reportFilter}
              onChange={(e) => setReportFilter(e.target.value)}
              aria-label="Filter Report Number"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            >
              <option value="ALL">Semua Report Number</option>
              {uniqueReports.map((rep) => (
                <option key={rep} value={rep}>
                  {rep}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Multi-tier Engineering Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">Tidak ada data joint yang sesuai filter.</p>
            <p className="text-xs text-slate-500">
              Ubah kata kunci pencarian, reset filter, atau tambahkan joint baru.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setLineFilter('ALL');
                  setReportFilter('ALL');
                  onStatusFilterChange('ALL');
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Reset Filter
              </button>
              <button
                type="button"
                onClick={onAddNew}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Tambah Joint Baru
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse" data-testid="rt-data-table">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-semibold">
                  <th rowSpan={3} className="py-2 px-2 border-r border-slate-200">No</th>
                  <th rowSpan={3} className="py-2 px-2 border-r border-slate-200 whitespace-nowrap">Date</th>
                  <th rowSpan={3} className="py-2 px-2 border-r border-slate-200 whitespace-nowrap">Report Number</th>
                  <th rowSpan={3} className="py-2 px-2 border-r border-slate-200 whitespace-nowrap">Line No.</th>
                  <th rowSpan={3} className="py-2 px-1.5 border-r border-slate-200 text-center">Dia.</th>
                  <th rowSpan={3} className="py-2 px-1.5 border-r border-slate-200 whitespace-nowrap">ID/KP</th>
                  <th rowSpan={3} className="py-2 px-2 border-r border-slate-200 whitespace-nowrap">Joint</th>
                  <th rowSpan={3} className="py-2 px-2 border-r border-slate-200 whitespace-nowrap">Welder</th>
                  <th colSpan={7} className="py-1.5 px-1.5 text-center border-r border-b border-slate-200">
                    FILM 4 X 10&quot;
                  </th>
                  <th colSpan={7} className="py-1.5 px-1.5 text-center border-r border-b border-slate-200">
                    FILM 4 X 15&quot;
                  </th>
                  <th rowSpan={3} className="py-2 px-2 border-r border-slate-200 text-center">
                    Remarks Orig
                  </th>
                  <th colSpan={2} className="py-1.5 px-1.5 text-center border-r border-b border-slate-200">
                    AfterRep
                  </th>
                  <th rowSpan={3} className="no-print py-2 px-2 border-r border-slate-200 text-center">
                    Drive
                  </th>
                  <th
                    rowSpan={3}
                    className="no-print sticky right-0 z-10 bg-slate-100 py-2 px-2.5 text-right border-l border-slate-200"
                  >
                    Aksi
                  </th>
                </tr>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th colSpan={3} className="py-1 px-1 text-center border-r border-slate-200">Radiography</th>
                  <th colSpan={2} className="py-1 px-1 text-center border-r border-slate-200">Film-2</th>
                  <th colSpan={2} className="py-1 px-1 text-center border-r border-slate-200">Film-n</th>
                  <th colSpan={3} className="py-1 px-1 text-center border-r border-slate-200">Radiography</th>
                  <th colSpan={2} className="py-1 px-1 text-center border-r border-slate-200">Film-2</th>
                  <th colSpan={2} className="py-1 px-1 text-center border-r border-slate-200">Film-n</th>
                  <th rowSpan={2} className="py-1 px-1.5 text-center border-r border-slate-200">R1</th>
                  <th rowSpan={2} className="py-1 px-1.5 text-center border-r border-slate-200">Rn</th>
                </tr>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-1 px-1 text-center border-r border-slate-200">Acc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rep</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rsc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Acc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rep</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Acc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rep</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Acc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rep</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rsc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Acc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rep</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Acc</th>
                  <th className="py-1 px-1 text-center border-r border-slate-200">Rep</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((row) => (
                  <tr key={row.id} className="group hover:bg-slate-50 transition-colors">
                    <td className="py-2 px-2 font-mono tabular-nums text-slate-600 border-r border-slate-100">
                      {row.no}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap text-slate-700 border-r border-slate-100">
                      {row.date}
                    </td>
                    <td className="py-2 px-2 font-mono whitespace-nowrap text-slate-700 border-r border-slate-100">
                      {row.reportNumber}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap text-slate-700 border-r border-slate-100">
                      {row.lineNo}
                    </td>
                    <td className="py-2 px-1.5 text-center font-mono tabular-nums text-slate-600 border-r border-slate-100">
                      {row.diameterInch || '·'}
                    </td>
                    <td className="py-2 px-1.5 text-slate-600 border-r border-slate-100">
                      {row.idNoKp || '·'}
                    </td>
                    <td className="py-2 px-2 font-semibold whitespace-nowrap text-slate-900 border-r border-slate-100">
                      {row.jointNumber}
                    </td>
                    <td className="py-2 px-2 font-mono whitespace-nowrap text-slate-700 border-r border-slate-100">
                      {row.welderStamp}
                    </td>

                    {/* FILM 4x10 */}
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x10.origAcc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x10.origRep)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x10.origRsc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x10.film2Acc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x10.film2Rep)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x10.filmNAcc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x10.filmNRep)}</td>

                    {/* FILM 4x15 */}
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x15.origAcc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x15.origRep)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x15.origRsc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x15.film2Acc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x15.film2Rep)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x15.filmNAcc)}</td>
                    <td className="py-2 px-1 text-center font-mono tabular-nums border-r border-slate-100">{numCell(row.film4x15.filmNRep)}</td>

                    {/* Remarks */}
                    <td className="py-2 px-2 text-center border-r border-slate-100">
                      {renderStatusText(row.remarksOriginal)}
                    </td>
                    <td className="py-2 px-1.5 text-center border-r border-slate-100">
                      {renderStatusText(row.remarksAfterRepR1)}
                    </td>
                    <td className="py-2 px-1.5 text-center border-r border-slate-100">
                      {renderStatusText(row.remarksAfterRepRn)}
                    </td>

                    <td className="no-print py-2 px-2 text-center border-r border-slate-100">
                      {row.driveUrl ? (
                        <a
                          href={row.driveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Buka folder Drive untuk ${row.jointNumber}`}
                          className="inline-flex items-center justify-center p-1 text-slate-600 hover:text-slate-900 rounded"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    <td className="no-print sticky right-0 z-10 bg-white group-hover:bg-slate-50 py-2 px-2.5 text-right whitespace-nowrap border-l border-slate-200">
                      {confirmDeleteId === row.id ? (
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(row.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-0.5 font-semibold text-white bg-rose-600 rounded hover:bg-rose-700"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900"
                          >
                            Batal
                          </button>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(row)}
                            aria-label={`Edit joint ${row.jointNumber}`}
                            className="p-1 text-slate-600 hover:text-slate-900 rounded hover:bg-slate-100"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(row.id)}
                            aria-label={`Hapus joint ${row.jointNumber}`}
                            className="p-1 text-slate-500 hover:text-rose-700 rounded hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
