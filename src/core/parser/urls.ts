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
export function checkUrl(raw: string, kind: ReferenceKind = 'link'): UrlCheck {
  if (typeof raw !== 'string') {
    return { url: '', safe: false, reason: 'URL must be a string' };
  }
  const url = raw.trim();
  if (url.length === 0) {
    return { url, safe: false, reason: 'URL is empty' };
  }
  if (/[\u0000-\u001f\u007f]/.test(url)) {
    return { url, safe: false, reason: 'URL contains control characters' };
  }
  if (/\s/.test(url) || url.includes('\\')) {
    return { url, safe: false, reason: 'URL contains whitespace or backslashes' };
  }
  if (url.startsWith('//')) {
    return { url, safe: false, reason: 'Protocol-relative URLs are not allowed' };
  }
  const match = SCHEME_PATTERN.exec(url);
  if (match) {
    const scheme = match[1].toLowerCase();
    const allowed = kind === 'image' ? SAFE_IMAGE_SCHEMES : SAFE_LINK_SCHEMES;
    if (!allowed.has(scheme)) {
      return { url, safe: false, reason: `Scheme "${scheme}" is not allowed` };
    }
    if (scheme === 'mailto' && !url.slice('mailto:'.length).includes('@')) {
      return { url, safe: false, reason: 'mailto URL is missing a recipient' };
    }
    if ((scheme === 'http' || scheme === 'https') && !url.slice(scheme.length + 1).startsWith('/')) {
      return { url, safe: false, reason: 'URL is missing a host' };
    }
  }
  return { url, safe: true };
}

export function isSafeUrl(raw: string, kind: ReferenceKind = 'link'): boolean {
  return checkUrl(raw, kind).safe;
}
