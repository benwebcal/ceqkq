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
export function extractReferences(source: string, file: string): ExtractedReferences {
  const lines = source.split(/\r\n|\n|\r/);
  const links: MarkdownReference[] = [];
  const images: MarkdownReference[] = [];
  const unsafe: MarkdownReference[] = [];
  let fenceMarker: string | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const lineNo = index + 1;
    const fence = FENCE_PATTERN.exec(line);
    if (fence) {
      const marker = fence[1];
      if (fenceMarker === null) fenceMarker = marker[0];
      else if (marker[0] === fenceMarker && marker.length >= (fenceMarker === '`' ? 3 : 3)) {
        fenceMarker = null;
      }
      continue;
    }
    if (fenceMarker !== null) continue;

    const pattern = /(!?)\[([^\]]*)\]\(\s*([^\s)]+)(?:\s+"[^"]*")?\s*\)/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(line)) !== null) {
      const kind: ReferenceKind = match[1] === '!' ? 'image' : 'link';
      const reference: MarkdownReference = {
        kind,
        text: match[2].trim(),
        url: match[3],
        line: lineNo,
        check: checkUrl(match[3], kind),
      };
      if (reference.check.safe) {
        (kind === 'image' ? images : links).push(reference);
      } else {
        unsafe.push(reference);
      }
    }
  }
  return { links, images, unsafe };
}

export function extractLinks(source: string, file: string): MarkdownReference[] {
  return extractReferences(source, file).links;
}

export function extractImages(source: string, file: string): MarkdownReference[] {
  return extractReferences(source, file).images;
}

/** Validate UTF-8 decoding strictness and reject empty or NUL-bearing bodies. */
export function validateDecodedText(buffer: Buffer, file: string): string {
  const decoded = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  const text = decoded.replace(/^\uFEFF/, '');
  if (text.trim().length === 0) {
    throw new EmptyContentError(file);
  }
  if (text.includes('\u0000')) {
    throw new InvalidContentError(file, 'Document contains NUL byte', 1);
  }
  return text;
}
