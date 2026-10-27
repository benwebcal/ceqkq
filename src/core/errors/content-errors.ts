/** Structured error types and diagnostics for the Markdown content pipeline. */

import { ValidationError } from '../validation.ts';

export type ContentErrorCode =
  | 'UNREADABLE_FILE'
  | 'INVALID_UTF8'
  | 'INVALID_CONTENT'
  | 'EMPTY_CONTENT'
  | 'MISSING_FRONTMATTER'
  | 'INVALID_FRONTMATTER'
  | 'DUPLICATE_SLUG'
  | 'UNSAFE_URL';

export type DiagnosticSeverity = 'error' | 'warning';

/** A single file-level diagnostic emitted by the loader, parser, or CLI. */
export interface ContentDiagnostic {
  /** Project-relative (or caller-supplied) path to the affected file. */
  file: string;
  /** One-based line number when the issue can be located in the source. */
  line?: number;
  code: ContentErrorCode;
  severity: DiagnosticSeverity;
  message: string;
}

/** Base class for every structured content failure. */
