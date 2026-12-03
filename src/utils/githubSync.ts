import type { GitHubSyncConfig, RtDataset } from '../types/rt';
import { exportRtSummaryCsv, parseRtSummaryCsv } from './csvParser';

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeUtf8Base64(base64: string): string {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function normalizeRepoCoordinates(ownerOrUrl: string, repoName: string): { owner: string; repo: string } {
  const trimmedOwner = ownerOrUrl.trim();
  const trimmedRepo = repoName.trim();

  if (trimmedOwner.includes('github.com/')) {
    const match = trimmedOwner.match(/github\.com\/([^/\s]+)\/([^/\s?#]+)/i);
    if (match) {
      return {
        owner: match[1],
        repo: match[2].replace(/\.git$/i, ''),
      };
    }
  }

  if (trimmedOwner.includes('/') && !trimmedRepo) {
    const [ownerPart, repoPart] = trimmedOwner.split('/').map((s) => s.trim());
    return {
      owner: ownerPart ?? '',
      repo: (repoPart ?? '').replace(/\.git$/i, ''),
    };
  }

  return {
    owner: trimmedOwner,
    repo: trimmedRepo.replace(/\.git$/i, ''),
  };
}

export function validateGitHubConfig(
  config: GitHubSyncConfig,
  requireToken: boolean
): string | null {
  const { owner, repo } = normalizeRepoCoordinates(config.owner, config.repo);
  if (!owner) return 'Nama Owner / Username GitHub wajib diisi.';
  if (!repo) return 'Nama Repository GitHub wajib diisi.';
  if (!config.branch.trim()) return 'Branch wajib diisi (contoh: main).';
  if (!config.filePath.trim()) return 'Path file wajib diisi (contoh: data/summary-rt.json).';
  if (requireToken && !config.token.trim()) {
    return 'GitHub Personal Access Token (PAT) diperlukan untuk Push/Commit ke repository.';
  }
  return null;
}

export interface GitHubSyncResult {
  message: string;
  commitUrl?: string;
  htmlUrl?: string;
  sha?: string;
}

function buildHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

export async function pullDatasetFromGitHub(config: GitHubSyncConfig): Promise<{
  dataset: RtDataset;
  result: GitHubSyncResult;
}> {
  const errorMsg = validateGitHubConfig(config, false);
  if (errorMsg) {
    throw new Error(errorMsg);
  }

  const { owner, repo } = normalizeRepoCoordinates(config.owner, config.repo);
  const cleanPath = config.filePath.trim().replace(/^\/+/, '');
  const branch = config.branch.trim();
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${cleanPath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}?ref=${encodeURIComponent(branch)}`;

  const response = await fetch(apiUrl, {
    method: 'GET',
    headers: buildHeaders(config.token),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail = payload?.message ? `: ${payload.message}` : '';
    throw new Error(`Gagal menarik data dari GitHub (HTTP ${response.status}${detail})`);
  }

  const data = (await response.json()) as {
    content?: string;
    encoding?: string;
    sha?: string;
    html_url?: string;
    download_url?: string;
  };

  let rawText = '';
  if (data.content && data.encoding === 'base64') {
    rawText = decodeUtf8Base64(data.content);
  } else if (data.download_url) {
    const rawRes = await fetch(data.download_url);
    if (!rawRes.ok) {
      throw new Error(`Gagal mengunduh isi file dari GitHub (HTTP ${rawRes.status})`);
    }
    rawText = await rawRes.text();
  } else {
    throw new Error('File GitHub kosong atau format tidak didukung.');
  }

  let dataset: RtDataset;
  if (cleanPath.toLowerCase().endsWith('.csv')) {
    dataset = parseRtSummaryCsv(rawText);
  } else {
    const parsed = JSON.parse(rawText) as RtDataset;
    if (!parsed || !Array.isArray(parsed.records) || !parsed.metadata) {
      throw new Error('Struktur JSON di repository tidak sesuai skema RT Summary.');
    }
    dataset = parsed;
  }

  return {
    dataset,
    result: {
      message: `Berhasil menarik ${dataset.records.length} joint dari ${owner}/${repo}/${cleanPath}.`,
      htmlUrl: data.html_url,
      sha: data.sha,
    },
  };
}

export async function pushDatasetToGitHub(
  config: GitHubSyncConfig,
  dataset: RtDataset,
  commitMessage: string
): Promise<GitHubSyncResult> {
  const errorMsg = validateGitHubConfig(config, true);
  if (errorMsg) {
    throw new Error(errorMsg);
  }

  const { owner, repo } = normalizeRepoCoordinates(config.owner, config.repo);
  const cleanPath = config.filePath.trim().replace(/^\/+/, '');
  const branch = config.branch.trim();
  const encodedPath = cleanPath.split('/').map(encodeURIComponent).join('/');
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
  const headers = buildHeaders(config.token);

  let existingSha: string | undefined;
  const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    method: 'GET',
    headers,
  });

  if (checkRes.ok) {
    const existingData = (await checkRes.json()) as { sha?: string };
    existingSha = existingData.sha;
  } else if (checkRes.status !== 404) {
    const payload = await checkRes.json().catch(() => null);
    throw new Error(`Gagal memeriksa file di GitHub (HTTP ${checkRes.status}: ${payload?.message ?? 'Error'})`);
  }

  const fileText = cleanPath.toLowerCase().endsWith('.csv')
    ? exportRtSummaryCsv(dataset)
    : JSON.stringify(dataset, null, 2);

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: commitMessage.trim() || `Update RT Summary (${dataset.records.length} joints)`,
      content: encodeUtf8Base64(fileText),
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  });

  if (!putRes.ok) {
    const payload = await putRes.json().catch(() => null);
    const detail = payload?.message ? `: ${payload.message}` : '';
    throw new Error(`Gagal push ke GitHub (HTTP ${putRes.status}${detail})`);
  }

  const putData = (await putRes.json()) as {
    content?: { html_url?: string; sha?: string };
    commit?: { html_url?: string };
  };

  return {
    message: `Berhasil commit & push ${dataset.records.length} joint ke ${owner}/${repo} (${branch}).`,
    commitUrl: putData.commit?.html_url,
    htmlUrl: putData.content?.html_url,
    sha: putData.content?.sha,
  };
}

export function detectGitHubPagesRepo(
  hostname: string,
  pathname: string
): { owner: string; repo: string } | null {
  const hostMatch = hostname.trim().toLowerCase().match(/^([a-z0-9-]+)\.github\.io$/);
  if (!hostMatch) return null;
  const owner = hostMatch[1];
  const segments = pathname.split('/').filter(Boolean);
  const repo = segments[0] ?? `${owner}.github.io`;
  return { owner, repo };
}

export const GITHUB_PAGES_WORKFLOW_YAML = `name: Deploy RT Summary Hub to GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: |
          if [ -f package-lock.json ]; then
            npm ci
          else
            npm install
          fi
      - run: |
          npm run lint
          npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;
