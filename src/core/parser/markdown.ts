/** Lightweight Markdown reference extraction (links and images) with safe URL checks. */

import { EmptyContentError, InvalidContentError } from '../errors/content-errors.ts';
import { checkUrl } from './urls.ts';
import type { ReferenceKind, UrlCheck } from './urls.ts';

export interface MarkdownReference {
  kind: ReferenceKind;
  /** Display/alt text, trimmed. */
  text: string;
  /** Raw URL as written in the document. */
  url: string;
  /** One-based line number in the source document. */
  line: number;
  /** Result of the URL safety check. */
  check: UrlCheck;
}

export interface ExtractedReferences {
  links: MarkdownReference[];
  images: MarkdownReference[];
  /** Lines inside fenced code blocks, excluded from extraction. */
  unsafe: MarkdownReference[];
}

const FENCE_PATTERN = /^\s*(`{3,}|~{3,})/;

/**
 * Extract inline Markdown links and images, skipping fenced code blocks.
 * Unsafe URLs are reported in `unsafe` rather than silently dropped.
 */
