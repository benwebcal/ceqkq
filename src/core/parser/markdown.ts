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

