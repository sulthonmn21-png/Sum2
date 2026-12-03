import { useEffect, useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { GitHubSyncPanel } from './components/GitHubSyncPanel';
import { JointDataTable, type TableStatusFilter } from './components/JointDataTable';
import { JointEntryForm } from './components/JointEntryForm';
import { ProjectInfoBar } from './components/ProjectInfoBar';
import { SummaryDashboard } from './components/SummaryDashboard';
import type { GitHubSyncConfig, RtDataset, RtJointRecord, RtProjectMetadata } from './types/rt';
import { exportRtSummaryCsv, parseRtSummaryCsv } from './utils/csvParser';
import { calculateRtSummary } from './utils/rtCalculations';
import {
  getInitialDataset,
  getInitialGitHubConfig,
  resetDatasetToSeed,
  saveDatasetToStorage,
  saveGitHubConfigToStorage,
} from './utils/storage';

type ActiveTab = 'summary' | 'table' | 'form' | 'github';

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [dataset, setDataset] = useState<RtDataset>(() => getInitialDataset());
  const [githubConfig, setGithubConfig] = useState<GitHubSyncConfig>(() => getInitialGitHubConfig());
  const [activeTab, setActiveTab] = useState<ActiveTab>('summary');
  const [tableStatusFilter, setTableStatusFilter] = useState<TableStatusFilter>('ALL');
  const [editingRecord, setEditingRecord] = useState<RtJointRecord | null>(null);
  const [notice, setNotice] = useState<{ text: string; undoRecord?: { record: RtJointRecord; index: number } } | null>(
    null
  );

  useEffect(() => {
    saveDatasetToStorage(dataset);
  }, [dataset]);

  useEffect(() => {
    saveGitHubConfigToStorage(githubConfig);
  }, [githubConfig]);

  const summary = useMemo(() => calculateRtSummary(dataset.records), [dataset.records]);

  const handleUpdateMetadata = (updated: RtProjectMetadata) => {
    setDataset((prev) => ({
      ...prev,
      metadata: updated,
      updatedAt: new Date().toISOString(),
    }));
    setNotice({ text: 'Informasi proyek berhasil diperbarui.' });
  };

  const handleExportCsv = () => {
    const csv = exportRtSummaryCsv(dataset);
    const slug = (dataset.metadata.project || 'summary-rt').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${slug}-radiography-summary.csv`, csv, 'text/csv;charset=utf-8;');
    setNotice({ text: 'File CSV Summary Radiography Test berhasil diunduh.' });
  };

  const handleDownloadJson = () => {
    downloadTextFile('summary-rt.json', JSON.stringify(dataset, null, 2), 'application/json;charset=utf-8;');
    setNotice({ text: 'Dataset JSON berhasil diunduh.' });
  };

  const handleSaveJoint = (record: RtJointRecord, mode: 'close' | 'continue') => {
    setDataset((prev) => {
      const existsIndex = prev.records.findIndex((r) => r.id === record.id);
      const nextRecords =
        existsIndex >= 0
          ? prev.records.map((r, i) => (i === existsIndex ? record : r))
          : [...prev.records, record];
      return {
        ...prev,
        records: nextRecords,
        updatedAt: new Date().toISOString(),
      };
    });

    if (editingRecord) {
      setNotice({ text: `Data joint ${record.jointNumber} berhasil diperbarui.` });
      setEditingRecord(null);
      setActiveTab('table');
    } else if (mode === 'continue') {
      setNotice({ text: `Joint ${record.jointNumber} tersimpan. Silakan lanjut input joint berikutnya.` });
    } else {
      setNotice({ text: `Joint ${record.jointNumber} berhasil ditambahkan.` });
      setActiveTab('table');
    }
  };

  const handleDeleteJoint = (id: string) => {
    const index = dataset.records.findIndex((r) => r.id === id);
    if (index === -1) return;
    const removed = dataset.records[index];
    setDataset((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.id !== id),
      updatedAt: new Date().toISOString(),
    }));
    setNotice({
      text: `Joint ${removed.jointNumber} dihapus.`,
      undoRecord: { record: removed, index },
    });
  };

  const handleUndoDelete = () => {
    if (!notice?.undoRecord) return;
    const { record, index } = notice.undoRecord;
    setDataset((prev) => {
      const copy = [...prev.records];
      copy.splice(Math.min(index, copy.length), 0, record);
      return {
        ...prev,
        records: copy,
        updatedAt: new Date().toISOString(),
      };
    });
    setNotice({ text: `Joint ${record.jointNumber} dipulihkan.` });
  };

  const handleImportCsvText = (csvText: string) => {
    try {
      const imported = parseRtSummaryCsv(csvText);
      if (imported.records.length === 0) {
        setNotice({ text: 'CSV tidak berisi baris joint yang valid.' });
        return;
      }
      setDataset(imported);
      setNotice({ text: `Berhasil mengimpor ${imported.records.length} joint dari file CSV.` });
    } catch {
      setNotice({ text: 'Gagal membaca file CSV. Pastikan format sesuai template Summary Radiography Test.' });
    }
  };

  const handleResetSeed = () => {
    const seeded = resetDatasetToSeed();
    setDataset(seeded);
    setTableStatusFilter('ALL');
    setNotice({ text: `Data dikembalikan ke ${seeded.records.length} joint awal.` });
  };

  const openNewJointForm = () => {
    setEditingRecord(null);
    setActiveTab('form');
  };

  const openEditJointForm = (record: RtJointRecord) => {
    setEditingRecord(record);
    setActiveTab('form');
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'summary', label: 'Ringkasan' },
    { id: 'table', label: 'Data Joint' },
    { id: 'form', label: 'Input & Edit' },
    { id: 'github', label: 'Sinkron GitHub' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('summary');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            RT Summary Hub
          </a>

          <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'form' && activeTab !== 'form') {
                      setEditingRecord(null);
                    }
                    setActiveTab(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={openNewJointForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Tambah Joint
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          className="md:hidden border-t border-slate-200 px-4 flex items-center gap-4 overflow-x-auto"
          aria-label="Navigasi mobile"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'form' && activeTab !== 'form') {
                    setEditingRecord(null);
                  }
                  setActiveTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                  isActive ? 'border-slate-900 text-slate-900 font-semibold' : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 print-container">
        {notice && (
          <div
            role="status"
            className="no-print flex items-center justify-between gap-4 bg-slate-900 text-white text-xs px-4 py-3 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <span>{notice.text}</span>
              {notice.undoRecord && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="font-semibold underline hover:text-slate-200 whitespace-nowrap"
                >
                  Urungkan
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup notifikasi"
              className="p-1 text-slate-300 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <ProjectInfoBar
          metadata={dataset.metadata}
          totalJoints={dataset.records.length}
          onUpdateMetadata={handleUpdateMetadata}
          onExportCsv={handleExportCsv}
          onPrint={() => window.print()}
        />

        {activeTab === 'summary' && (
          <SummaryDashboard
            summary={summary}
            records={dataset.records}
            onFilterRepairJoints={() => {
              setTableStatusFilter('PENDING_R1');
              setActiveTab('table');
            }}
            onEditJoint={openEditJointForm}
          />
        )}

        {activeTab === 'table' && (
          <JointDataTable
            records={dataset.records}
            statusFilter={tableStatusFilter}
            onStatusFilterChange={setTableStatusFilter}
            onEdit={openEditJointForm}
            onDelete={handleDeleteJoint}
            onImportCsvText={handleImportCsvText}
            onResetToSeed={handleResetSeed}
            onAddNew={openNewJointForm}
          />
        )}

        {activeTab === 'form' && (
          <JointEntryForm
            records={dataset.records}
            editingRecord={editingRecord}
            onSave={handleSaveJoint}
            onCancel={() => {
              setEditingRecord(null);
              setActiveTab('table');
            }}
          />
        )}

        {activeTab === 'github' && (
          <GitHubSyncPanel
            config={githubConfig}
            dataset={dataset}
            onConfigChange={setGithubConfig}
            onDatasetPulled={(pulled) => {
              setDataset(pulled);
              setNotice({ text: `Dataset berhasil disinkronkan dari GitHub (${pulled.records.length} joint).` });
            }}
            onDownloadJson={handleDownloadJson}
            onDownloadCsv={handleExportCsv}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>{dataset.metadata.company} · {dataset.metadata.project || 'Radiography Test Summary'}</span>
          <span className="tabular-nums">
            Terakhir diperbarui: {new Date(dataset.updatedAt).toLocaleString('id-ID')}
          </span>
        </div>
      </footer>
    </div>
  );
}
