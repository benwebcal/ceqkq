/** Boundary checks for article names, article bodies, indexes, and layout. */

import fs from 'node:fs';
import path from 'node:path';
import {
  ARTICLES_DIR,
  INDEX_FILE,
  PROJECT_ROOT,
  REQUIRED_DIRS,
  REQUIRED_FILES,
  ROOT_DOC_FILES,
  isMarkdownFile,
} from './paths.ts';
import type { ArticleIndex, ValidationResult } from './types.ts';

export class ValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[], message = 'Validation failed') {
    super(issues.length > 0 ? `${message}: ${issues.join('; ')}` : message);
    this.name = 'ValidationError';
    this.issues = issues;
  }
}

export function toResult(issues: readonly string[]): ValidationResult {
  const list = [...issues];
  return { ok: list.length === 0, issues: list };
}

/** Check that a file name is a safe, plain markdown article name. */
export function validateArticleName(name: string): string[] {
  const issues: string[] = [];
  if (typeof name !== 'string' || name.length === 0) {
    return ['Article name must be a non-empty string'];
  }
  if (name.includes('/') || name.includes('\\') || path.isAbsolute(name) || /^[a-zA-Z]:/.test(name)) {
    issues.push(`Article name must not contain path separators: ${name}`);
  }
  if (!isMarkdownFile(name)) {
    issues.push(`Not a markdown file: ${name}`);
  }
  if (name === '.md' || name.startsWith('..')) {
    issues.push(`Reserved or hidden article name: ${name}`);
  }
  if (/[\u0000-\u001f\u007f]/.test(name)) {
    issues.push(`Article name contains control characters: ${name}`);
  }
  const stem = name.replace(/\.md$/i, '');
  if (stem.trim().length === 0) {
    issues.push(`Article name has an empty stem: ${name}`);
  }
  return issues;
}

/** Validate that an article body contains readable text and no NUL bytes. */
export function validateArticleContent(content: string, name: string): string[] {
  const issues: string[] = [];
  if (typeof content !== 'string') {
    return [`Article content is not a string: ${name}`];
  }
  if (content.includes('\u0000')) {
    issues.push(`Article contains NUL byte: ${name}`);
  }
  if (content.trim().length === 0) {
    issues.push(`Article is empty: ${name}`);
  }
  return issues;
}

/** Verify that an index is structurally sound and matches the files on disk. */
export function validateIndex(index: unknown, filenames: readonly string[]): string[] {
  const issues: string[] = [];
  if (!index || typeof index !== 'object' || Array.isArray(index)) {
    return ['Index must be a JSON object'];
  }
  const candidate = index as Partial<ArticleIndex>;
  if (candidate.version !== 1) {
    issues.push(`Unsupported index version: ${String(candidate.version)}`);
  }
  if (!Array.isArray(candidate.articles)) {
    issues.push('Index "articles" must be an array');
    return issues;
  }
  if (candidate.count !== candidate.articles.length) {
    issues.push(`Index count ${String(candidate.count)} does not match ${candidate.articles.length} entries`);
  }
  const seen = new Set<string>();
  for (const entry of candidate.articles) {
    if (!entry || typeof entry !== 'object') {
      issues.push('Index contains a non-object entry');
      continue;
    }
    if (typeof entry.filename !== 'string') {
      issues.push('Index entry is missing a filename');
      continue;
    }
    issues.push(...validateArticleName(entry.filename).map((issue) => `Index: ${issue}`));
    if (seen.has(entry.filename)) {
      issues.push(`Duplicate index entry: ${entry.filename}`);
    }
    seen.add(entry.filename);
    if (typeof entry.title !== 'string' || entry.title.length === 0) {
      issues.push(`Index entry has an invalid title: ${entry.filename}`);
    }
    if (typeof entry.bytes !== 'number' || !Number.isInteger(entry.bytes) || entry.bytes < 0) {
      issues.push(`Index entry has an invalid byte size: ${entry.filename}`);
    }
    if (typeof entry.lines !== 'number' || !Number.isInteger(entry.lines) || entry.lines < 0) {
      issues.push(`Index entry has an invalid line count: ${entry.filename}`);
    }
  }
  const expected = [...filenames].sort();
  for (const name of expected) {
    if (!seen.has(name)) {
      issues.push(`Missing index entry: ${name}`);
    }
  }
  for (const name of seen) {
    if (!expected.includes(name)) {
      issues.push(`Index references a missing article: ${name}`);
    }
  }
  return issues;
}

/** Validate the required directory layout, and confirm root corpus migration. */
export function validateLayout(root: string = PROJECT_ROOT): string[] {
  const issues: string[] = [];
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    return [`Project root does not exist: ${root}`];
  }
  const normalize = (abs: string) => path.relative(root, abs).split(path.sep).join('/');
  for (const dir of REQUIRED_DIRS) {
    const absolute = path.resolve(root, path.relative(PROJECT_ROOT, dir));
    if (!fs.existsSync(absolute)) {
      issues.push(`Missing directory: ${normalize(absolute)}`);
    } else if (!fs.statSync(absolute).isDirectory()) {
      issues.push(`Expected a directory: ${normalize(absolute)}`);
    }
  }
  for (const file of REQUIRED_FILES) {
    const absolute = path.resolve(root, path.relative(PROJECT_ROOT, file));
    if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
      issues.push(`Missing file: ${normalize(absolute)}`);
    }
  }
  for (const name of fs.readdirSync(root)) {
    const full = path.join(root, name);
    if (isMarkdownFile(name) && !ROOT_DOC_FILES.includes(name) && fs.statSync(full).isFile()) {
      issues.push(`Unmigrated root article: ${name}`);
    }
  }
  return issues;
}

/** Validate all article files and the index inside a given project root. */
export function validateCorpus(root: string = PROJECT_ROOT): ValidationResult {
  const issues = validateLayout(root);
  const articlesDir = path.join(root, path.relative(PROJECT_ROOT, ARTICLES_DIR));
  const indexPath = path.join(root, path.relative(PROJECT_ROOT, INDEX_FILE));
  if (!fs.existsSync(articlesDir) || !fs.statSync(articlesDir).isDirectory()) {
    return toResult(issues);
  }
  const filenames = fs.readdirSync(articlesDir)
    .filter((name) => isMarkdownFile(name) || name === 'index.json')
    .sort();
  for (const name of filenames) {
    if (name === 'index.json') continue;
    issues.push(...validateArticleName(name).map((issue) => `Article: ${issue}`));
    const full = path.join(articlesDir, name);
    if (!fs.statSync(full).isFile()) {
      issues.push(`Article is not a regular file: ${name}`);
      continue;
    }
    const body = fs.readFileSync(full, 'utf8');
    issues.push(...validateArticleContent(body, name));
  }
  if (!fs.existsSync(indexPath)) {
    issues.push('Missing file: index.json');
  } else {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
      issues.push(...validateIndex(parsed, filenames.filter((name) => name !== 'index.json')));
    } catch (error) {
      issues.push(`Invalid index.json: ${(error as Error).message}`);
    }
  }
  return toResult(issues);
}
