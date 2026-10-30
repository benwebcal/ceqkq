/** URL extraction safety checks for Markdown links and images. */

export type ReferenceKind = 'link' | 'image';

export interface UrlCheck {
  /** Original URL string, trimmed. */
  url: string;
  safe: boolean;
  /** Reason for rejection when `safe` is false. */
  reason?: string;
}

const SAFE_LINK_SCHEMES = new Set(['http', 'https', 'mailto']);
const SAFE_IMAGE_SCHEMES = new Set(['http', 'https']);
const SCHEME_PATTERN = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;

/**
 * Check whether a URL is safe to emit. Relative paths and fragment links are
 * allowed; explicit schemes are restricted to a small allowlist.
 */
