/** URL extraction safety checks for Markdown links and images. */

export type ReferenceKind = 'link' | 'image';

export interface UrlCheck {
  /** Original URL string, trimmed. */
  url: string;
  safe: boolean;
  /** Reason for rejection when `safe` is false. */
  reason?: string;
}
