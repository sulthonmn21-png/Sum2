import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeUtf8Base64,
  detectGitHubPagesRepo,
  encodeUtf8Base64,
  normalizeRepoCoordinates,
  validateGitHubConfig,
} from './githubSync';

test('encodes and decodes UTF-8 strings safely via base64', () => {
  const sample = 'PT INTERGY INDONESIA — JARGAS DEMAK (4x10") ✓';
  const encoded = encodeUtf8Base64(sample);
  assert.equal(decodeUtf8Base64(encoded), sample);
});

test('normalizes GitHub owner/repo from URL or slash notation', () => {
  assert.deepEqual(normalizeRepoCoordinates('https://github.com/intergy/rt-summary.git', ''), {
    owner: 'intergy',
    repo: 'rt-summary',
  });
  assert.deepEqual(normalizeRepoCoordinates('intergy/rt-summary', ''), {
    owner: 'intergy',
    repo: 'rt-summary',
  });
  assert.deepEqual(normalizeRepoCoordinates('intergy', 'rt-summary'), {
    owner: 'intergy',
    repo: 'rt-summary',
  });
});

test('detects owner and repository from GitHub Pages URL', () => {
  assert.deepEqual(detectGitHubPagesRepo('sulthon.github.io', '/rt-summary-hub/'), {
    owner: 'sulthon',
    repo: 'rt-summary-hub',
  });
  assert.deepEqual(detectGitHubPagesRepo('sulthon.github.io', '/'), {
    owner: 'sulthon',
    repo: 'sulthon.github.io',
  });
  assert.equal(detectGitHubPagesRepo('localhost', '/'), null);
});

test('validates GitHub config requirements for pull and push', () => {
  const missingRepo = validateGitHubConfig(
    { owner: 'intergy', repo: '', branch: 'main', filePath: 'data/summary.json', token: '' },
    false
  );
  assert.ok(missingRepo);

  const validPull = validateGitHubConfig(
    { owner: 'intergy', repo: 'rt-summary', branch: 'main', filePath: 'data/summary.json', token: '' },
    false
  );
  assert.equal(validPull, null);

  const missingTokenPush = validateGitHubConfig(
    { owner: 'intergy', repo: 'rt-summary', branch: 'main', filePath: 'data/summary.json', token: '' },
    true
  );
  assert.ok(missingTokenPush);
});
