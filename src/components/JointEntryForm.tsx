import { useEffect, useState } from 'react';
import { Check, Plus, RotateCcw } from 'lucide-react';
import type { FilmCounts, RtJointRecord, RtRemarkStatus } from '../types/rt';
import {
  deriveOriginalRemark,
  emptyFilmCounts,
  suggestNextJointLabel,
  suggestNextJointNo,
} from '../utils/rtCalculations';

interface JointEntryFormProps {
  records: RtJointRecord[];
  editingRecord: RtJointRecord | null;
  onSave: (record: RtJointRecord, mode: 'close' | 'continue') => void;
  onCancel: () => void;
}

function buildBlankRecord(records: RtJointRecord[]): RtJointRecord {
  const last = records[records.length - 1];
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    no: suggestNextJointNo(records),
    date: last?.date && /^\d{4}-\d{2}-\d{2}$/.test(last.date) ? last.date : todayIso,
    reportNumber: last?.reportNumber ?? '',
    lineNo: last?.lineNo ?? 'PIPELINE',
    diameterInch: last?.diameterInch ?? '',
    idNoKp: last?.idNoKp ?? '',
    jointNumber: last ? suggestNextJointLabel(last.jointNumber) : 'J. 01',
    welderStamp: last?.welderStamp ?? 'W-01',
    film4x10: emptyFilmCounts(),
    film4x15: emptyFilmCounts(),
    remarksOriginal: '',
    remarksAfterRepR1: '',
    remarksAfterRepRn: '',
    driveUrl: last?.driveUrl ?? '',
  };
}

export function JointEntryForm({ records, editingRecord, onSave, onCancel }: JointEntryFormProps) {
  const [form, setForm] = useState<RtJointRecord>(() =>
    editingRecord ? structuredClone(editingRecord) : buildBlankRecord(records)
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [manualOrigOverride, setManualOrigOverride] = useState<boolean>(false);

  useEffect(() => {
    if (editingRecord) {
      setForm(structuredClone(editingRecord));
      setManualOrigOverride(false);
    } else {
      setForm(buildBlankRecord(records));
      setManualOrigOverride(false);
    }
    setErrors([]);
  }, [editingRecord, records]);

  const computedOrig = deriveOriginalRemark(form.film4x10, form.film4x15, form.remarksOriginal);
  const effectiveRemarksOrig = manualOrigOverride ? form.remarksOriginal : computedOrig || form.remarksOriginal;

  const updateFilm = (
    size: 'film4x10' | 'film4x15',
    field: keyof FilmCounts,
    rawVal: string
  ) => {
    const parsed = rawVal === '' ? 0 : Math.max(0, Number.parseInt(rawVal, 10) || 0);
    setForm((prev) => ({
      ...prev,
      [size]: {
        ...prev[size],
        [field]: parsed,
      },
    }));
  };

  const validateAndSubmit = (mode: 'close' | 'continue') => {
    const validationErrors: string[] = [];
    if (!form.no.trim()) validationErrors.push('Nomor urut (No) wajib diisi.');
    if (!form.date.trim()) validationErrors.push('Tanggal pengujian wajib diisi.');
    if (!form.reportNumber.trim()) validationErrors.push('Report Number wajib diisi.');
    if (!form.jointNumber.trim()) validationErrors.push('Joint Number wajib diisi.');
    if (!form.welderStamp.trim()) validationErrors.push('Welder Stamp wajib diisi.');

    const totalFilm =
      form.film4x10.origAcc +
      form.film4x10.origRep +
      form.film4x10.origRsc +
      form.film4x15.origAcc +
      form.film4x15.origRep +
      form.film4x15.origRsc;

    if (totalFilm === 0 && !effectiveRemarksOrig) {
      validationErrors.push('Isi minimal satu jumlah film Original (Acc/Rep/Rsc) atau pilih Remarks Original.');
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    const recordToSave: RtJointRecord = {
      ...form,
      no: form.no.trim().padStart(2, '0'),
      remarksOriginal: effectiveRemarksOrig,
    };

    onSave(recordToSave, mode);

    if (mode === 'continue') {
      const nextSeed = [...records, recordToSave];
      setForm(buildBlankRecord(nextSeed));
      setManualOrigOverride(false);
    }
  };

  const renderFilmCountInputs = (title: string, size: 'film4x10' | 'film4x15') => {
    const counts = form[size];
    const sizeLabel = size === 'film4x10' ? '4x10' : '4x15';
    return (
      <div className="border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            Total: {counts.origAcc + counts.origRep + counts.origRsc + counts.film2Acc + counts.film2Rep + counts.filmNAcc + counts.filmNRep} film
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600">Radiography (Original)</p>
            <div className="grid grid-cols-3 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-emerald-700 font-medium">Acc</span>
                <input
                  type="number"
                  min={0}
                  aria-label={`${sizeLabel} Original Acc`}
                  value={counts.origAcc || ''}
                  placeholder="0"
                  onChange={(e) => updateFilm(size, 'origAcc', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-amber-700 font-medium">Rep</span>
                <input
                  type="number"
                  min={0}
                  aria-label={`${sizeLabel} Original Rep`}
                  value={counts.origRep || ''}
                  placeholder="0"
                  onChange={(e) => updateFilm(size, 'origRep', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-rose-700 font-medium">Rsc</span>
                <input
                  type="number"
                  min={0}
                  aria-label={`${sizeLabel} Original Rsc`}
                  value={counts.origRsc || ''}
                  placeholder="0"
                  onChange={(e) => updateFilm(size, 'origRsc', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600">Film-2 (After Rep 1)</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-emerald-700 font-medium">Acc</span>
                <input
                  type="number"
                  min={0}
                  aria-label={`${sizeLabel} Film-2 Acc`}
                  value={counts.film2Acc || ''}
                  placeholder="0"
                  onChange={(e) => updateFilm(size, 'film2Acc', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-amber-700 font-medium">Rep</span>
                <input
                  type="number"
                  min={0}
                  aria-label={`${sizeLabel} Film-2 Rep`}
                  value={counts.film2Rep || ''}
                  placeholder="0"
                  onChange={(e) => updateFilm(size, 'film2Rep', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600">Film-n (After Rep N)</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-emerald-700 font-medium">Acc</span>
                <input
                  type="number"
                  min={0}
                  aria-label={`${sizeLabel} Film-n Acc`}
                  value={counts.filmNAcc || ''}
                  placeholder="0"
                  onChange={(e) => updateFilm(size, 'filmNAcc', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-amber-700 font-medium">Rep</span>
                <input
                  type="number"
                  min={0}
                  aria-label={`${sizeLabel} Film-n Rep`}
                  value={counts.filmNRep || ''}
                  placeholder="0"
                  onChange={(e) => updateFilm(size, 'filmNRep', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        validateAndSubmit('close');
      }}
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {editingRecord ? `Edit Joint ${editingRecord.jointNumber}` : 'Input Data Joint Radiography Baru'}
          </h2>
          <p className="text-xs text-slate-500">
            Formulir terstruktur pengganti ekstensi Google Apps Script dengan kalkulasi remarks otomatis
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Remarks Original:</span>
          <span
            className={`font-bold ${
              effectiveRemarksOrig === 'ACC'
                ? 'text-emerald-700'
                : effectiveRemarksOrig === 'REP'
                  ? 'text-amber-700'
                  : effectiveRemarksOrig === 'RSC'
                    ? 'text-rose-700'
                    : 'text-slate-400'
            }`}
          >
            {effectiveRemarksOrig || 'Belum ditentukan'}
          </span>
        </div>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-xs text-rose-800 space-y-1">
          <p className="font-semibold">Periksa data input sebelum menyimpan:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Identity section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">No. Urut</span>
          <input
            type="text"
            value={form.no}
            onChange={(e) => setForm({ ...form, no: e.target.value })}
            placeholder="47"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Date (Tanggal Uji)</span>
          <input
            type="text"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            placeholder="2026-06-08"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Report Number</span>
          <input
            type="text"
            value={form.reportNumber}
            onChange={(e) => setForm({ ...form, reportNumber: e.target.value })}
            placeholder="014/RT/IT/NI/VI/26"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Line No.</span>
          <input
            type="text"
            value={form.lineNo}
            onChange={(e) => setForm({ ...form, lineNo: e.target.value })}
            placeholder="PIPELINE / PIPING"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Inchi / Dia.</span>
          <input
            type="text"
            value={form.diameterInch}
            onChange={(e) => setForm({ ...form, diameterInch: e.target.value })}
            placeholder="Opsional (mis. 6)"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">ID. No. / KP</span>
          <input
            type="text"
            value={form.idNoKp}
            onChange={(e) => setForm({ ...form, idNoKp: e.target.value })}
            placeholder="Opsional"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Joint Number</span>
          <input
            type="text"
            value={form.jointNumber}
            onChange={(e) => setForm({ ...form, jointNumber: e.target.value })}
            placeholder="J. 38"
            className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Welder Stamp</span>
          <input
            type="text"
            value={form.welderStamp}
            onChange={(e) => setForm({ ...form, welderStamp: e.target.value })}
            placeholder="W-01"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>
      </div>

      {/* Film inputs */}
      <div className="space-y-4">
        {renderFilmCountInputs('FILM 4 X 10"', 'film4x10')}
        {renderFilmCountInputs('FILM 4 X 15"', 'film4x15')}
      </div>

      {/* Remarks & Drive link */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Remarks Original</span>
          <select
            value={effectiveRemarksOrig}
            onChange={(e) => {
              setManualOrigOverride(true);
              setForm({ ...form, remarksOriginal: e.target.value as RtRemarkStatus });
            }}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          >
            <option value="">Otomatis dari Film</option>
            <option value="ACC">ACC (Accepted)</option>
            <option value="REP">REP (Repair)</option>
            <option value="RSC">RSC (Reshoot)</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">AfterRep R1</span>
          <select
            value={form.remarksAfterRepR1}
            onChange={(e) => setForm({ ...form, remarksAfterRepR1: e.target.value as RtRemarkStatus })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          >
            <option value="">— Belum ada —</option>
            <option value="ACC">ACC (Accepted)</option>
            <option value="REP">REP (Repair lagi)</option>
            <option value="RSC">RSC (Reshoot)</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">AfterRep Rn</span>
          <select
            value={form.remarksAfterRepRn}
            onChange={(e) => setForm({ ...form, remarksAfterRepRn: e.target.value as RtRemarkStatus })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          >
            <option value="">— Belum ada —</option>
            <option value="ACC">ACC (Accepted)</option>
            <option value="REP">REP (Repair)</option>
            <option value="RSC">RSC (Reshoot)</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Link Folder Bukti (Drive/Repo)</span>
          <input
            type="url"
            value={form.driveUrl}
            onChange={(e) => setForm({ ...form, driveUrl: e.target.value })}
            placeholder="https://drive.google.com/..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </label>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={() => {
            setForm(buildBlankRecord(records));
            setManualOrigOverride(false);
            setErrors([]);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Form
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Batal
          </button>

          {!editingRecord && (
            <button
              type="button"
              onClick={() => validateAndSubmit('continue')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Simpan &amp; Tambah Lagi
            </button>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            {editingRecord ? 'Simpan Perubahan' : 'Simpan Joint'}
          </button>
        </div>
      </div>
    </form>
  );
}
