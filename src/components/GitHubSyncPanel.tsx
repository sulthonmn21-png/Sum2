import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import type { GitHubSyncConfig, RtDataset } from '../types/rt';
import {
  GITHUB_PAGES_WORKFLOW_YAML,
  pullDatasetFromGitHub,
  pushDatasetToGitHub,
} from '../utils/githubSync';

interface GitHubSyncPanelProps {
  config: GitHubSyncConfig;
  dataset: RtDataset;
  onConfigChange: (next: GitHubSyncConfig) => void;
  onDatasetPulled: (dataset: RtDataset) => void;
  onDownloadJson: () => void;
  onDownloadCsv: () => void;
}

export function GitHubSyncPanel({
  config,
  dataset,
  onConfigChange,
  onDatasetPulled,
  onDownloadJson,
  onDownloadCsv,
}: GitHubSyncPanelProps) {
  const [showToken, setShowToken] = useState(false);
  const [commitMessage, setCommitMessage] = useState(
    `Update RT Summary (${dataset.records.length} joints)`
  );
  const [statusState, setStatusState] = useState<{
    type: 'idle' | 'loading' | 'success' | 'error';
    message: string;
    link?: string;
  }>({ type: 'idle', message: '' });
  const [copiedWorkflow, setCopiedWorkflow] = useState(false);

  const handlePull = async () => {
    setStatusState({ type: 'loading', message: 'Menarik data dari repositori GitHub...' });
    try {
      const { dataset: pulled, result } = await pullDatasetFromGitHub(config);
      onDatasetPulled(pulled);
      setStatusState({
        type: 'success',
        message: result.message,
        link: result.htmlUrl,
      });
    } catch (err) {
      setStatusState({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menarik data dari GitHub.',
      });
    }
  };

  const handlePush = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusState({ type: 'loading', message: 'Mengunggah commit ke repositori GitHub...' });
    try {
      const result = await pushDatasetToGitHub(config, dataset, commitMessage);
      setStatusState({
        type: 'success',
        message: result.message,
        link: result.commitUrl ?? result.htmlUrl,
      });
    } catch (err) {
      setStatusState({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal push data ke GitHub.',
      });
    }
  };

  const handleCopyWorkflow = async () => {
    try {
      await navigator.clipboard.writeText(GITHUB_PAGES_WORKFLOW_YAML);
      setCopiedWorkflow(true);
      setTimeout(() => setCopiedWorkflow(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: GitHub Repository Sync via REST API */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-slate-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">Sinkronisasi Repositori GitHub</h2>
          </div>
          <p className="text-xs text-slate-500">
            Pengganti penyimpanan Google Sheets: simpan dan tarik file data JSON atau CSV langsung dari repositori GitHub Anda melalui GitHub REST API.
          </p>
        </div>

        <form onSubmit={handlePush} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Owner / Username (atau URL Repo)</span>
              <input
                type="text"
                value={config.owner}
                onChange={(e) => onConfigChange({ ...config, owner: e.target.value })}
                placeholder="username atau https://github.com/user/repo"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Nama Repository</span>
              <input
                type="text"
                value={config.repo}
                onChange={(e) => onConfigChange({ ...config, repo: e.target.value })}
                placeholder="rt-summary-jargas"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Branch</span>
              <input
                type="text"
                value={config.branch}
                onChange={(e) => onConfigChange({ ...config, branch: e.target.value })}
                placeholder="main"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Path File di Repo (.json atau .csv)</span>
              <input
                type="text"
                value={config.filePath}
                onChange={(e) => onConfigChange({ ...config, filePath: e.target.value })}
                placeholder="data/summary-rt.json"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">
              GitHub Personal Access Token (PAT) — disimpan hanya di browser Anda
            </span>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={config.token}
                onChange={(e) => onConfigChange({ ...config, token: e.target.value })}
                placeholder="ghp_... atau github_pat_... (opsional untuk pull repo publik)"
                className="w-full pr-10 pl-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Sembunyikan token' : 'Tampilkan token'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Pesan Commit (saat Push)</span>
            <input
              type="text"
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </label>

          {statusState.type !== 'idle' && (
            <div
              role="status"
              data-testid="github-sync-status"
              className={`rounded-lg p-3.5 text-xs border ${
                statusState.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : statusState.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <p className="font-medium">{statusState.message}</p>
              {statusState.link && (
                <a
                  href={statusState.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 font-semibold underline"
                >
                  Lihat di GitHub
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handlePull}
              disabled={statusState.type === 'loading'}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Pull dari GitHub
            </button>

            <button
              type="submit"
              disabled={statusState.type === 'loading'}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
              Commit &amp; Push ke GitHub
            </button>
          </div>
        </form>
      </section>

      {/* Right: GitHub Pages Hosting & Manual Export */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1 border-b border-slate-200 pb-4">
          <h2 className="text-base font-bold text-slate-900">Deploy di GitHub Pages &amp; Ekspor</h2>
          <p className="text-xs text-slate-500">
            Aplikasi ini 100% statis (tanpa server Google Apps Script), sehingga dapat langsung di-host gratis di GitHub Pages.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">Unduh Snapshot Data untuk Commit Manual</p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onDownloadJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Unduh summary-rt.json
            </button>
            <button
              type="button"
              onClick={onDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Unduh summary-rt.csv
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-700">
              Workflow GitHub Actions (.github/workflows/deploy.yml)
            </p>
            <button
              type="button"
              onClick={handleCopyWorkflow}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              {copiedWorkflow ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedWorkflow ? 'Tersalin' : 'Salin YAML'}
            </button>
          </div>
          <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg text-[11px] font-mono overflow-x-auto leading-relaxed max-h-64">
            {GITHUB_PAGES_WORKFLOW_YAML}
          </pre>
        </div>
      </section>
    </div>
  );
}
