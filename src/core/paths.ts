/** Canonical project paths and safe path resolution helpers. */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));

export const PROJECT_ROOT = path.resolve(moduleDir, '..', '..');
export const SRC_DIR = path.join(PROJECT_ROOT, 'src');
export const SRC_CONTENT_DIR = path.join(SRC_DIR, 'content');
export const SRC_CORE_DIR = path.join(SRC_DIR, 'core');
export const CONTENT_DIR = path.join(PROJECT_ROOT, 'content');
export const ARTICLES_DIR = path.join(CONTENT_DIR, 'articles');
export const INDEX_FILE = path.join(ARTICLES_DIR, 'index.json');
export const SCRIPTS_DIR = path.join(PROJECT_ROOT, 'scripts');
export const TESTS_DIR = path.join(PROJECT_ROOT, 'tests');
export const README_FILE = path.join(PROJECT_ROOT, 'README.md');
export const CHANGELOG_FILE = path.join(PROJECT_ROOT, 'CHANGELOG.md');

export const REQUIRED_DIRS: readonly string[] = [
  SRC_CONTENT_DIR,
  SRC_CORE_DIR,
  SCRIPTS_DIR,
  TESTS_DIR,
  ARTICLES_DIR,
];

export const REQUIRED_FILES: readonly string[] = [
  INDEX_FILE,
  README_FILE,
  CHANGELOG_FILE,
];

export const ROOT_DOC_FILES: readonly string[] = ['README.md', 'CHANGELOG.md'];

export function isMarkdownFile(name: string): boolean {
  return name.toLowerCase().endsWith('.md');
}

/**
 * Resolve `relativePath` strictly inside `baseDir`, rejecting absolute paths
 * and parent-directory traversal.
 */
export function resolveWithin(baseDir: string, relativePath: string): string {
  if (typeof relativePath !== 'string' || relativePath.length === 0) {
    throw new Error('Article name must be a non-empty string');
  }
  if (path.isAbsolute(relativePath) || /^[a-zA-Z]:[\\/]/.test(relativePath)) {
    throw new Error(`Absolute paths are not allowed: ${relativePath}`);
  }
  const normalized = relativePath.replace(/\\/g, '/');
  const segments = normalized.split('/');
  if (segments.some((segment) => segment === '..' || segment === '.' || segment === '')) {
    throw new Error(`Path traversal is not allowed: ${relativePath}`);
  }
  const resolved = path.resolve(baseDir, ...segments);
  const base = path.resolve(baseDir);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error(`Resolved path escapes base directory: ${relativePath}`);
  }
  return resolved;
}
