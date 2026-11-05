/** Shared types for the composable content processing pipeline. */

import type { ContentDiagnostic } from '../core/errors/content-errors.ts';
import type { ArticleEntry } from '../core/types.ts';

export type PipelineStageName = 'load' | 'normalize' | 'validate' | 'sanitize' | 'render';

export interface FilenameRules {
  /** Regex matching a canonical article file name, with capture groups. */
  pattern: string;
  extension: string;
  maxLength: number;
  forbiddenChars: string;
  forbiddenNames: string[];
  requireBracePrefix: boolean;
}

export interface SanitizeRules {
  /** Tags removed together with their entire content. */
  stripTags: string[];
  /** Tags allowed to remain as HTML (all other tags are unwrapped). */
  allowedTags: string[];
  /** Attributes retained per allowed tag. */
  allowedAttributes: Record<string, string[]>;
  maxHtmlLength: number;
  stripComments: boolean;
  collapseBlankLines: boolean;
}

export interface LinkRules {
  allowedLinkSchemes: string[];
  allowedImageSchemes: string[];
  /** Non-empty allowlist of hostnames; empty means all non-blocked hosts are fine. */
  allowedDomains: string[];
  blockedDomains: string[];
  allowRelative: boolean;
  allowFragments: boolean;
  addRelNoFollow: boolean;
  /** What to do with a disallowed link/image: strip the markup or fail validation. */
  onUnsafe: 'strip' | 'error';
}

export interface ContentRules {
  version: number;
  categories: Record<string, string>;
  defaultCategory: string;
  allowedCategories: string[];
  minYear: number;
  maxYear: number;
  defaultYear: number;
  siteSuffixes: string[];
  genericSources: string[];
  siteSuffixPattern: string;
  minSourceLength: number;
  maxSlugLength: number;
  forbiddenFilenameChars: string;
  filename: FilenameRules;
  sanitize: SanitizeRules;
  links: LinkRules;
}

/** Input document carried from the load stage onward. */
export interface RawArticle {
  /** Exact file name inside the articles directory. */
  filename: string;
  /** Raw UTF-8 text read from disk. */
  raw: string;
  /** Project-relative or caller-supplied label used in diagnostics. */
  file: string;
}

/** Normalized article content produced by the normalize stage. */
export interface NormalizedArticle {
  filename: string;
  file: string;
  title: string;
  topic: string;
  source: string;
  category: string;
  year: number | null;
  slug: string;
  body: string;
  /** True when the fixable issues were recorded rather than treated as errors. */
  issues: string[];
}

/** Final renderable record with sanitized HTML/plain text and index metadata. */
export interface ProcessedArticle {
  filename: string;
  file: string;
  title: string;
  topic: string;
  source: string;
  category: string;
  year: number | null;
  slug: string;
  text: string;
  html: string;
  links: string[];
  images: string[];
  entry: ArticleEntry;
  warnings: string[];
}

export interface PipelineResult<T> {
  ok: boolean;
  items: T[];
  diagnostics: ContentDiagnostic[];
}

export interface PipelineStage<I, O> {
  readonly name: PipelineStageName;
  run(input: I, context: PipelineContext): O;
}

export interface PipelineContext {
  rules: ContentRules;
  /** Shared diagnostics collector across all pipeline stages. */
  diagnostics: ContentDiagnostic[];
}
