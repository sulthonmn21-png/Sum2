import { useState } from 'react';
import { Download, Printer, Pencil, Check, X } from 'lucide-react';
import type { RtProjectMetadata } from '../types/rt';

interface ProjectInfoBarProps {
  metadata: RtProjectMetadata;
  totalJoints: number;
  onUpdateMetadata: (updated: RtProjectMetadata) => void;
  onExportCsv: () => void;
  onPrint: () => void;
}

export function ProjectInfoBar({
  metadata,
  totalJoints,
  onUpdateMetadata,
  onExportCsv,
  onPrint,
}: ProjectInfoBarProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<RtProjectMetadata>(metadata);

  const startEdit = () => {
    setDraft(metadata);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateMetadata({
      company: draft.company.trim() || metadata.company,
      title: draft.title.trim() || metadata.title,
      client: draft.client.trim(),
      project: draft.project.trim(),
      periode: draft.periode.trim(),
      contractor: draft.contractor.trim(),
      accCriteria: draft.accCriteria.trim(),
    });
    setIsEditing(false);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      {!isEditing ? (
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
              <span>{metadata.company}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalJoints} Joint Terdata</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {metadata.title}
            </h1>
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-2 pt-1 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Client</dt>
                <dd className="font-semibold text-slate-900">{metadata.client || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Project</dt>
                <dd className="font-semibold text-slate-900">{metadata.project || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Contractor</dt>
                <dd className="font-semibold text-slate-900">{metadata.contractor || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Periode</dt>
                <dd className="font-semibold text-slate-900">{metadata.periode || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Acc. Criteria</dt>
                <dd className="font-semibold text-slate-900">{metadata.accCriteria || '—'}</dd>
              </div>
            </dl>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Edit Info Proyek
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Cetak
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Ekspor CSV
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Edit Informasi Proyek</h2>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              aria-label="Tutup edit info proyek"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Perusahaan</span>
              <input
                type="text"
                value={draft.company}
                onChange={(e) => setDraft({ ...draft, company: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Judul Dokumen</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Client</span>
              <input
                type="text"
                value={draft.client}
                onChange={(e) => setDraft({ ...draft, client: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Project</span>
              <input
                type="text"
                value={draft.project}
                onChange={(e) => setDraft({ ...draft, project: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Contractor</span>
              <input
                type="text"
                value={draft.contractor}
                onChange={(e) => setDraft({ ...draft, contractor: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Periode</span>
              <input
                type="text"
                value={draft.periode}
                onChange={(e) => setDraft({ ...draft, periode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Acceptance Criteria</span>
              <input
                type="text"
                value={draft.accCriteria}
                onChange={(e) => setDraft({ ...draft, accCriteria: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Simpan Perubahan
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
