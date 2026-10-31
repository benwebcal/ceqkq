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
