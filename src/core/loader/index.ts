/** Strict Markdown file loader with structured exceptions and diagnostic collection. */

import fs from 'node:fs';
import path from 'node:path';
import {
  DuplicateSlugError,
  InvalidFrontmatterError,
  InvalidUtf8Error,
  UnreadableFileError,
  UnsafeUrlError,
  type ContentDiagnostic,
} from '../errors/content-errors.ts';
import { parseMarkdown, parseMarkdownBuffer } from '../parser/index.ts';
import type { ParsedDocument, ParseOptions } from '../parser/index.ts';
import { validateArticleName } from '../validation.ts';

export interface LoadOptions extends ParseOptions {
  /** Label used in diagnostics (defaults to the file path). */
  displayName?: string;
}

/** Read a single Markdown file with strict UTF-8, name, and parse checks. */
export function loadMarkdown(file: string, options: LoadOptions = {}): ParsedDocument {
  const label = options.displayName ?? file;
  const base = path.basename(file);
  const nameIssues = validateArticleName(base);
  if (nameIssues.length > 0) {
    throw new InvalidFrontmatterError(label, nameIssues.join('; '), 1);
  }
  let buffer: Buffer;
  try {
    const stat = fs.statSync(file);
    if (!stat.isFile()) {
      throw new Error('not a regular file');
    }
    buffer = fs.readFileSync(file);
  } catch (error) {
    throw new UnreadableFileError(label, error);
  }
  try {
    return parseMarkdownBuffer(buffer, label, options);
  } catch (error) {
    if (error instanceof Error && error.name === 'TypeError' && /UTF-8/i.test(error.message)) {
      throw new InvalidUtf8Error(label);
    }
    throw error;
  }
}

/** Recursively list `.md` files under `dir`, sorted deterministically. */
export function listMarkdownFiles(dir: string): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    throw new UnreadableFileError(dir, error);
  }
  const result: string[] = [];
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...listMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      result.push(full);
    }
  }
  return result;
}

export interface LoadDirectoryResult {
  documents: ParsedDocument[];
  diagnostics: ContentDiagnostic[];
}

/** Load every Markdown file in `dir`, collecting per-file diagnostics instead of aborting. */
