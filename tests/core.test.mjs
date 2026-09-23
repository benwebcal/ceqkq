/** Unit tests for core paths, metadata parsing, and validation boundaries. */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ARTICLES_DIR,
  INDEX_FILE,
  PROJECT_ROOT,
  REQUIRED_DIRS,
  REQUIRED_FILES,
  isMarkdownFile,
  resolveWithin,
} from '../src/core/paths.ts';
import { parseArticleMetadata, buildIndex, readIndex, writeIndex, syncIndex } from '../src/core/index.ts';
import {
  ValidationError,
  toResult,
  validateArticleName,
  validateArticleContent,
  validateIndex,
  validateLayout,
  validateCorpus,
} from '../src/core/validation.ts';
import { listArticleNames, loadArticle, findByTitle } from '../src/content/corpus.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

function makeTempProject(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ceqkq-test-'));
  for (const dir of ['src/content', 'src/core', 'scripts', 'tests', 'content/articles']) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  }
  fs.writeFileSync(path.join(root, 'README.md'), '# Test\n');
  fs.writeFileSync(path.join(root, 'CHANGELOG.md'), '# Changelog\n');
  fs.writeFileSync(path.join(root, 'content', 'articles', 'index.json'), '{"version":1,"count":0,"articles":[]}\n');
  for (const [name, body] of Object.entries(files)) {
    fs.writeFileSync(path.join(root, 'content', 'articles', name), body);
  }
  return root;
}

test('isMarkdownFile only accepts .md case-insensitively', () => {
  assert.equal(isMarkdownFile('article.md'), true);
  assert.equal(isMarkdownFile('ARTICLE.MD'), true);
  assert.equal(isMarkdownFile('index.json'), false);
  assert.equal(isMarkdownFile('.md'), true);
});

test('resolveWithin allows nested relative paths and rejects traversal', () => {
  const base = path.join(PROJECT_ROOT, 'content', 'articles');
  assert.equal(resolveWithin(base, 'a.md'), path.join(base, 'a.md'));
  assert.equal(resolveWithin(base, 'sub/a.md'), path.join(base, 'sub', 'a.md'));
  assert.throws(() => resolveWithin(base, '../README.md'), /traversal/i);
  assert.throws(() => resolveWithin(base, '/etc/passwd'), /absolute/i);
  assert.throws(() => resolveWithin(base, 'C:\\Windows\\win.ini'), /absolute/i);
  assert.throws(() => resolveWithin(base, ''), /non-empty/i);
  assert.throws(() => resolveWithin(base, 'sub/../a.md'), /traversal/i);
});

test('validateArticleName checks extension, separators, control chars and empty stems', () => {
  assert.deepEqual(validateArticleName('{2026测试：标题-来源.md'), []);
  assert.ok(validateArticleName('notes.txt').length > 0);
  assert.ok(validateArticleName('../secret.md').length > 0);
  assert.ok(validateArticleName('a/b.md').length > 0);
  assert.ok(validateArticleName('.md').length > 0);
  assert.ok(validateArticleName('bad\u0000name.md').length > 0);
  assert.ok(validateArticleName('').length > 0);
});

test('validateArticleContent rejects empty bodies and NUL bytes', () => {
  assert.deepEqual(validateArticleContent('hello\n', 'a.md'), []);
  assert.ok(validateArticleContent('   \n  ', 'a.md').length > 0);
  assert.ok(validateArticleContent('a\u0000b', 'a.md').length > 0);
  assert.ok(validateArticleContent(null, 'a.md').length > 0);
});

test('toResult reports ok only when there are no issues', () => {
  assert.deepEqual(toResult([]), { ok: true, issues: [] });
  assert.deepEqual(toResult(['bad']), { ok: false, issues: ['bad'] });
});

test('parseArticleMetadata handles colon and hyphen variants', () => {
  assert.deepEqual(
    parseArticleMetadata('{2026百科速览：633彩票网登录入口-哔哩农业.md'),
    {
      filename: '{2026百科速览：633彩票网登录入口-哔哩农业.md',
      title: '{2026百科速览',
      topic: '633彩票网登录入口-哔哩农业',
      source: '哔哩农业',
    },
  );
  assert.deepEqual(
    parseArticleMetadata('plain.md'),
    { filename: 'plain.md', title: 'plain', topic: '', source: '' },
  );
  assert.equal(parseArticleMetadata('{2026精选公告707070彩票-脉脉教育.md').title, '{2026精选公告707070彩票-脉脉教育');
  assert.equal(parseArticleMetadata('{2026测试：无连字符.md').source, '');
});

test('validateIndex enforces version, count, field types and filesystem agreement', () => {
  const index = {
    version: 1,
    count: 1,
    articles: [{
      filename: 'a.md', title: 'a', topic: '', source: '', bytes: 3, lines: 1,
    }],
  };
  assert.deepEqual(validateIndex(index, ['a.md']), []);
  assert.ok(validateIndex(null, ['a.md']).length > 0);
  assert.ok(validateIndex({ ...index, version: 2 }, ['a.md']).length > 0);
  assert.ok(validateIndex({ ...index, count: 2 }, ['a.md']).length > 0);
  assert.ok(validateIndex(index, ['a.md', 'b.md']).some((i) => i.includes('Missing index entry')));
  assert.ok(validateIndex(index, []).some((i) => i.includes('missing article')));
  assert.ok(validateIndex({ ...index, articles: [index.articles[0], index.articles[0]], count: 2 }, ['a.md'])
    .some((i) => i.includes('Duplicate')));
  assert.ok(validateIndex({ ...index, articles: [{ ...index.articles[0], bytes: -1 }] }, ['a.md']).length > 0);
});

test('buildIndex, writeIndex and readIndex round-trip deterministically', () => {
  const root = makeTempProject({ 'b.md': 'line1\nline2\n', 'a.md': 'hello' });
  try {
    const dir = path.join(root, 'content', 'articles');
    const index = buildIndex(dir);
    assert.equal(index.version, 1);
    assert.equal(index.count, 2);
    assert.deepEqual(index.articles.map((a) => a.filename), ['a.md', 'b.md']);
    assert.deepEqual(index.articles.map((a) => a.bytes), [5, 12]);
    assert.deepEqual(index.articles.map((a) => a.lines), [1, 2]);
    const out = path.join(dir, 'index.json');
    writeIndex(index, out);
    assert.deepEqual(readIndex(out), index);
    assert.equal(fs.existsSync(`${out}.tmp`), false);
    const result = syncIndex(dir, out);
    assert.equal(result.ok, true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('buildIndex rejects missing directories and invalid article names', () => {
  const root = makeTempProject();
  try {
    assert.throws(() => buildIndex(path.join(root, 'missing')), ValidationError);
    fs.writeFileSync(path.join(root, 'content', 'articles', 'bad.txt'), 'x');
    assert.throws(() => buildIndex(path.join(root, 'content', 'articles')), ValidationError);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('validateLayout checks required dirs, files and unmigrated root articles', () => {
  assert.deepEqual(validateLayout(PROJECT_ROOT), []);
  const root = makeTempProject();
  try {
    assert.deepEqual(validateLayout(root), []);
    fs.writeFileSync(path.join(root, 'orphan.md'), 'stray');
    const issues = validateLayout(root);
    assert.ok(issues.some((issue) => issue.includes('Unmigrated root article')));
    assert.equal(REQUIRED_DIRS.length, 5);
    assert.equal(REQUIRED_FILES.length, 3);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('validateCorpus detects corrupt index and invalid article bodies', () => {
  const root = makeTempProject({ 'a.md': 'hello' });
  try {
    const dir = path.join(root, 'content', 'articles');
    writeIndex(buildIndex(dir), path.join(dir, 'index.json'));
    assert.equal(validateCorpus(root).ok, true);
    fs.writeFileSync(path.join(dir, 'index.json'), '{not json');
    assert.ok(validateCorpus(root).issues.some((i) => i.includes('Invalid index.json')));
    fs.writeFileSync(path.join(dir, 'a.md'), '');
    writeIndex(buildIndex(dir), path.join(dir, 'index.json'));
    assert.ok(validateCorpus(root).issues.some((i) => i.includes('Article is empty')));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('corpus API loads articles and guards against traversal and bad queries', () => {
  const names = listArticleNames();
  assert.equal(names.length, 500);
  assert.deepEqual(names, [...names].sort());
  const sample = names[0];
  const { entry, body } = loadArticle(sample);
  assert.equal(entry.filename, sample);
  assert.equal(Buffer.byteLength(body, 'utf8'), entry.bytes);
  assert.ok(findByTitle('彩票').length > 0);
  assert.throws(() => loadArticle('../README.md'), ValidationError);
  assert.throws(() => loadArticle('does-not-exist.md'), ValidationError);
  assert.throws(() => loadArticle('index.json'), ValidationError);
  assert.throws(() => findByTitle('   '), ValidationError);
  assert.equal(fs.existsSync(INDEX_FILE), true);
  assert.equal(fs.existsSync(ARTICLES_DIR), true);
});

test('test directory is co-located with core and content modules', () => {
  assert.equal(path.dirname(here), PROJECT_ROOT);
});
