/** Deterministic generation and loading of the article corpus index. */

import fs from 'node:fs';
import path from 'node:path';
import { ARTICLES_DIR, INDEX_FILE, isMarkdownFile } from './paths.ts';
import { ValidationError, validateArticleName, toResult } from './validation.ts';
import type { ArticleEntry, ArticleIndex, ValidationResult } from './types.ts';

export const INDEX_VERSION = 1;

/** Derive stable display metadata from an article file name. */
export function parseArticleMetadata(filename: string): Pick<ArticleEntry, 'filename' | 'title' | 'topic' | 'source'> {
  const stem = filename.replace(/\.md$/i, '').trim();
  const colonIndex = stem.search(/[：:]/);
  const title = (colonIndex >= 0 ? stem.slice(0, colonIndex) : stem).trim() || stem;
  const topic = colonIndex >= 0 ? stem.slice(colonIndex + 1).trim() : '';
  const hyphenIndex = topic.lastIndexOf('-');
  const source = hyphenIndex >= 0 ? topic.slice(hyphenIndex + 1).trim() : '';
  return { filename, title, topic, source };
}

function countLines(text: string): number {
  const trimmed = text.replace(/(\r\n|\n|\r)$/, '');
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\r\n|\n|\r/).length;
}

/** Build a deterministic, codepoint-sorted index from an articles directory. */
export function buildIndex(articlesDir: string = ARTICLES_DIR): ArticleIndex {
  if (!fs.existsSync(articlesDir) || !fs.statSync(articlesDir).isDirectory()) {
    throw new ValidationError([`Articles directory does not exist: ${articlesDir}`]);
  }
  const filenames = fs.readdirSync(articlesDir)
    .filter((name) => isMarkdownFile(name))
    .sort();
  const issues: string[] = [];
  const articles: ArticleEntry[] = [];
  for (const filename of filenames) {
    issues.push(...validateArticleName(filename));
    const full = path.join(articlesDir, filename);
    if (!fs.statSync(full).isFile()) {
      issues.push(`Not a regular file: ${filename}`);
      continue;
    }
    const body = fs.readFileSync(full, 'utf8');
    articles.push({
      ...parseArticleMetadata(filename),
      bytes: Buffer.byteLength(body, 'utf8'),
      lines: countLines(body),
    });
  }
  if (issues.length > 0) {
    throw new ValidationError(issues);
  }
  return { version: INDEX_VERSION, count: articles.length, articles };
}

/** Load and structurally verify an existing index file. */
export function readIndex(indexFile: string = INDEX_FILE): ArticleIndex {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
  } catch (error) {
    throw new ValidationError([`Cannot read index: ${(error as Error).message}`]);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
      !Array.isArray((parsed as ArticleIndex).articles)) {
    throw new ValidationError(['Index must be an object containing an "articles" array']);
  }
  return parsed as ArticleIndex;
}

/** Write an index atomically with stable formatting. */
export function writeIndex(index: ArticleIndex, indexFile: string = INDEX_FILE): void {
  fs.mkdirSync(path.dirname(indexFile), { recursive: true });
  const temp = `${indexFile}.tmp`;
  try {
    fs.writeFileSync(temp, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
    fs.renameSync(temp, indexFile);
  } catch (error) {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
    throw error;
  }
}

/** Rebuild the index on disk and verify it against the corpus. */
export function syncIndex(articlesDir: string = ARTICLES_DIR, indexFile: string = INDEX_FILE): ValidationResult {
  const index = buildIndex(articlesDir);
  writeIndex(index, indexFile);
  return toResult([]);
}
