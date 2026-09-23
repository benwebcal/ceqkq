/** Unit tests for script helpers and CLI validation behaviour. */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { renderCatalog } from '../scripts/docs.mjs';
import { ARTICLES_DIR, PROJECT_ROOT } from '../src/core/paths.ts';
import { readIndex } from '../src/core/index.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

test('renderCatalog produces a deterministic markdown table', () => {
  const index = {
    version: 1,
    count: 2,
    articles: [
      { filename: 'b.md', title: 'A | B', topic: 'topic', source: 'Src', bytes: 5, lines: 1 },
      { filename: 'a.md', title: 'Plain', topic: 'topic', source: '', bytes: 3, lines: 1 },
    ],
  };
  const out = renderCatalog(index);
  assert.match(out, /^# Article Catalog/);
  assert.match(out, /Total articles: 2/);
  assert.ok(out.includes('A \\| B'));
  assert.ok(out.includes('[b.md](articles/b.md)'));
  assert.equal(out, renderCatalog(index));
});

test('scripts/check.mjs passes on the migrated corpus', () => {
  const output = execFileSync(process.execPath, [path.join(PROJECT_ROOT, 'scripts', 'check.mjs')], {
    encoding: 'utf8',
  });
  assert.match(output, /check passed/);
});

test('scripts/docs.mjs generates a catalog matching index.json', () => {
  execFileSync(process.execPath, [path.join(PROJECT_ROOT, 'scripts', 'docs.mjs')], { encoding: 'utf8' });
  const catalog = fs.readFileSync(path.join(PROJECT_ROOT, 'content', 'CATALOG.md'), 'utf8');
  const index = readIndex(path.join(ARTICLES_DIR, 'index.json'));
  assert.match(catalog, new RegExp(`Total articles: ${index.count}`));
  assert.equal(catalog, renderCatalog(index));
});

test('scripts/migrate.mjs --dry-run reports pending files without modifying them', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ceqkq-migrate-'));
  try {
    for (const dir of ['src/content', 'src/core', 'scripts', 'tests', 'content/articles']) {
      fs.mkdirSync(path.join(root, dir), { recursive: true });
    }
    fs.writeFileSync(path.join(root, 'README.md'), '# Test\n');
    fs.writeFileSync(path.join(root, 'CHANGELOG.md'), '# Changelog\n');
    fs.writeFileSync(path.join(root, 'sample.md'), 'body');
    const output = execFileSync(
      process.execPath,
      [path.join(PROJECT_ROOT, 'scripts', 'migrate.mjs'), '--dry-run'],
      { cwd: root, encoding: 'utf8' },
    );
    assert.match(output, /1 article\(s\) would be migrated/);
    assert.equal(fs.existsSync(path.join(root, 'sample.md')), true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('scripts/check.mjs exits non-zero on a broken layout', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ceqkq-broken-'));
  try {
    assert.throws(
      () => execFileSync(process.execPath, [path.join(PROJECT_ROOT, 'scripts', 'check.mjs')], {
        cwd: root, stdio: 'pipe',
      }),
      (error) => error.status === 1 && /Layout check failed/.test(error.stderr.toString()),
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('tests live in the tests directory', () => {
  assert.equal(path.basename(here), 'tests');
});
