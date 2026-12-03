import { SEED_FORM_SUMMARY_CSV } from '../data/seedCsv';
import type { GitHubSyncConfig, RtDataset } from '../types/rt';
import { parseRtSummaryCsv } from './csvParser';
import { detectGitHubPagesRepo } from './githubSync';

const DATASET_STORAGE_KEY = 'rt_summary_hub_dataset_v1';
const GITHUB_CONFIG_STORAGE_KEY = 'rt_summary_hub_github_config_v1';

export function getInitialDataset(): RtDataset {
  try {
    const raw = window.localStorage.getItem(DATASET_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RtDataset;
      if (parsed && Array.isArray(parsed.records) && parsed.metadata) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt localStorage and fall back to seed
  }
  return parseRtSummaryCsv(SEED_FORM_SUMMARY_CSV);
}

export function saveDatasetToStorage(dataset: RtDataset): void {
  try {
    window.localStorage.setItem(DATASET_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDatasetToSeed(): RtDataset {
  const seed = parseRtSummaryCsv(SEED_FORM_SUMMARY_CSV);
  saveDatasetToStorage(seed);
  return seed;
}

export function getInitialGitHubConfig(): GitHubSyncConfig {
  const params = new URLSearchParams(window.location.search);
  const detected = detectGitHubPagesRepo(window.location.hostname, window.location.pathname);

  let saved: Partial<GitHubSyncConfig> = {};
  try {
    const raw = window.localStorage.getItem(GITHUB_CONFIG_STORAGE_KEY);
    if (raw) {
      saved = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    }
  } catch {
    // Ignore corrupt storage
  }

  return {
    owner: params.get('owner') || saved.owner || detected?.owner || '',
    repo: params.get('repo') || saved.repo || detected?.repo || '',
    branch: params.get('branch') || saved.branch || 'main',
    filePath: params.get('path') || saved.filePath || 'data/summary-rt.json',
    token: saved.token ?? '',
  };
}

export function saveGitHubConfigToStorage(config: GitHubSyncConfig): void {
  try {
    window.localStorage.setItem(GITHUB_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
