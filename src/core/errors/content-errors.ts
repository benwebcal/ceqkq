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
  | 'UNSAFE_URL'
  | 'OVERSIZED_FILE'
  | 'PATH_TRAVERSAL'
  | 'UNSUPPORTED_MARKUP'
  | 'DUPLICATE_TITLE'
  | 'MALFORMED_YEAR'
  | 'CONFLICTING_METADATA';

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
export class ContentError extends ValidationError {
  readonly code: ContentErrorCode;
  readonly file: string;
  readonly line?: number;

  constructor(
    code: ContentErrorCode,
    message: string,
    file: string,
    line?: number,
  ) {
    super([message], `[${code}] ${file}${line ? `:${line}` : ''}: ${message}`);
    this.name = 'ContentError';
    this.code = code;
    this.file = file;
    this.line = line;
  }

  /** Convert this exception into a file-level diagnostic. */
  toDiagnostic(): ContentDiagnostic {
    return {
      file: this.file,
      ...(this.line === undefined ? {} : { line: this.line }),
      code: this.code,
      severity: 'error',
      message: this.issues[0],
    };
  }
}

export class UnreadableFileError extends ContentError {
  constructor(file: string, cause: unknown) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    super('UNREADABLE_FILE', `Cannot read file (${reason})`, file);
    this.name = 'UnreadableFileError';
  }
}

export class InvalidUtf8Error extends ContentError {
  constructor(file: string, offset?: number) {
    super(
      'INVALID_UTF8',
      offset === undefined
        ? 'File is not valid UTF-8'
        : `Invalid UTF-8 byte sequence at byte offset ${offset}`,
      file,
    );
    this.name = 'InvalidUtf8Error';
  }
}

export class InvalidContentError extends ContentError {
  constructor(file: string, message: string, line?: number) {
    super('INVALID_CONTENT', message, file, line);
    this.name = 'InvalidContentError';
  }
}

export class EmptyContentError extends ContentError {
  constructor(file: string) {
    super('EMPTY_CONTENT', 'File contains no readable text', file, 1);
    this.name = 'EmptyContentError';
  }
}

export class MissingFrontmatterError extends ContentError {
  constructor(file: string) {
    super('MISSING_FRONTMATTER', 'Missing front matter block delimited by "---"', file, 1);
    this.name = 'MissingFrontmatterError';
  }
}

export class InvalidFrontmatterError extends ContentError {
  constructor(file: string, message: string, line?: number) {
    super('INVALID_FRONTMATTER', message, file, line);
    this.name = 'InvalidFrontmatterError';
  }
}

export class DuplicateSlugError extends ContentError {
  constructor(file: string, slug: string, firstFile: string) {
    super('DUPLICATE_SLUG', `Duplicate slug "${slug}" (first seen in ${firstFile})`, file);
    this.name = 'DuplicateSlugError';
  }
}

export class UnsafeUrlError extends ContentError {
  constructor(file: string, url: string, reason: string, line?: number) {
    super('UNSAFE_URL', `Unsafe URL "${url}": ${reason}`, file, line);
    this.name = 'UnsafeUrlError';
  }
}

/** Severity of a specific diagnostic code, derived from the configured rules. */
export function severityForCode(code: ContentErrorCode, rules: Readonly<Record<string, string>> = {}): DiagnosticSeverity {
  const defaultWarning = code === 'DUPLICATE_SLUG' || code === 'UNSAFE_URL' || code === 'DUPLICATE_TITLE';
  const configured = rules[code];
  if (configured === 'error' || configured === 'warning') return configured;
  return defaultWarning ? 'warning' : 'error';
}

/** Format a list of diagnostics as `file:line: [CODE] message` lines. */
export function formatDiagnostics(diagnostics: readonly ContentDiagnostic[]): string[] {
  return diagnostics.map((item) => {
    const location = item.line === undefined ? item.file : `${item.file}:${item.line}`;
    const severity = item.severity === 'warning' ? 'warning' : 'error';
    return `${location}: [${severity}] [${item.code}] ${item.message}`;
  });
}

/** Count diagnostics by severity and distinct affected files. */
export function summarizeDiagnostics(diagnostics: readonly ContentDiagnostic[]): {
  errors: number;
  warnings: number;
  files: number;
} {
  let errors = 0;
  let warnings = 0;
  const files = new Set<string>();
  for (const item of diagnostics) {
    if (item.severity === 'error') errors += 1;
    else warnings += 1;
    files.add(item.file);
  }
  return { errors, warnings, files: files.size };
}
