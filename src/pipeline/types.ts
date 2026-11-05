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

