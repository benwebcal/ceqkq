/** High-level API for reading the migrated article corpus. */

import fs from 'node:fs';
import path from 'node:path';
import { ARTICLES_DIR, INDEX_FILE, resolveWithin } from '../core/paths.ts';
import { ValidationError, validateArticleName } from '../core/validation.ts';
import { readIndex } from '../core/index.ts';
import type { ArticleEntry, ArticleIndex } from '../core/types.ts';

export function listArticleNames(articlesDir: string = ARTICLES_DIR): string[] {
  if (!fs.existsSync(articlesDir) || !fs.statSync(articlesDir).isDirectory()) {
    throw new ValidationError([`Articles directory does not exist: ${articlesDir}`]);
  }
  return fs.readdirSync(articlesDir)
    .filter((name) => name.toLowerCase().endsWith('.md'))
    .sort();
}

export function loadArticle(
  filename: string,
  articlesDir: string = ARTICLES_DIR,
): { entry: ArticleEntry; body: string } {
  const issues = validateArticleName(filename);
  if (issues.length > 0) {
    throw new ValidationError(issues, 'Invalid article request');
  }
  const full = resolveWithin(articlesDir, filename);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    throw new ValidationError([`Article not found: ${filename}`], 'Invalid article request');
  }
  const body = fs.readFileSync(full, 'utf8');
  const index = readIndex(path.join(articlesDir, 'index.json'));
  const entry = index.articles.find((candidate) => candidate.filename === filename);
  if (!entry) {
    throw new ValidationError([`Article is not indexed: ${filename}`], 'Invalid article request');
  }
  return { entry, body };
}

export function loadIndex(indexFile: string = INDEX_FILE): ArticleIndex {
  return readIndex(indexFile);
}

export function findByTitle(needle: string, indexFile: string = INDEX_FILE): ArticleEntry[] {
  if (typeof needle !== 'string' || needle.trim().length === 0) {
    throw new ValidationError(['Search term must be a non-empty string']);
  }
  const query = needle.trim();
  return loadIndex(indexFile).articles.filter(
    (article) => article.title.includes(query) || article.topic.includes(query),
  );
}
