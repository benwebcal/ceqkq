/** Core Markdown parser: front matter plus body and link/image references. */

import { DuplicateSlugError, EmptyContentError, UnsafeUrlError } from '../errors/content-errors.ts';
import { parseFrontmatter, serializeFrontmatter } from './frontmatter.ts';
import { extractReferences, validateDecodedText } from './markdown.ts';
import type { Frontmatter } from '../../content/schema/frontmatter.ts';
import type { ExtractedReferences, MarkdownReference } from './markdown.ts';

export interface ParsedDocument {
  /** Source file path as supplied by the caller. */
  file: string;
  frontmatter: Frontmatter;
  /** Markdown body without the front matter block, leading blank lines trimmed. */
  body: string;
  /** One-based line number where the body starts in the original document. */
  bodyStartLine: number;
  links: MarkdownReference[];
  images: MarkdownReference[];
  /** Unsafe links and images discovered during extraction. */
  unsafeReferences: MarkdownReference[];
}

export interface ParseOptions {
  /** Map of slug -> first file that claimed it, for duplicate detection across a corpus. */
  seenSlugs?: Map<string, string>;
  /** Throw UnsafeUrlError on unsafe references instead of collecting them. */
  strictUrls?: boolean;
}

export interface ParseResult {
  document: ParsedDocument;
  references: ExtractedReferences;
}

/** Parse a UTF-8 Markdown source string into a structured document. */
export function parseMarkdown(
  source: string,
  file = '<input>',
  options: ParseOptions = {},
): ParsedDocument {
  if (typeof source !== 'string' || source.trim().length === 0) {
    throw new EmptyContentError(file);
  }
  const block = parseFrontmatter(source, file);
  const { frontmatter } = block;
  if (options.seenSlugs) {
    const existing = options.seenSlugs.get(frontmatter.slug);
    if (existing !== undefined && existing !== file) {
      throw new DuplicateSlugError(file, frontmatter.slug, existing);
    }
    if (existing === undefined) options.seenSlugs.set(frontmatter.slug, file);
  }
  const lines = source.split(/\r\n|\n|\r/);
  const bodyLines = lines.slice(block.lineCount);
  let leading = 0;
  while (leading < bodyLines.length && bodyLines[leading].trim().length === 0) leading += 1;
  const body = bodyLines.slice(leading).join('\n');
  if (body.trim().length === 0) {
    throw new EmptyContentError(file);
  }
  const bodyStartLine = block.lineCount + leading + 1;
  const references = extractReferences(body, file);
  for (const ref of [...references.links, ...references.images, ...references.unsafe]) {
    ref.line += bodyStartLine - 1;
  }
  if (options.strictUrls && references.unsafe.length > 0) {
    const first = references.unsafe[0];
    throw new UnsafeUrlError(file, first.url, first.check.reason ?? 'unsafe URL', first.line);
  }
  return {
    file,
    frontmatter,
    body,
    bodyStartLine,
    links: references.links,
    images: references.images,
    unsafeReferences: references.unsafe,
  };
}

/** Parse a UTF-8 byte buffer with strict decoding and reference extraction. */
export function parseMarkdownBuffer(
  buffer: Buffer,
  file = '<input>',
  options: ParseOptions = {},
): ParsedDocument {
  return parseMarkdown(validateDecodedText(buffer, file), file, options);
}

/** Parse a document and return both the structured document and raw references. */
export function parseWithReferences(
  source: string,
  file = '<input>',
  options: ParseOptions = {},
): ParseResult {
  const document = parseMarkdown(source, file, options);
  return {
    document,
    references: {
      links: document.links,
      images: document.images,
      unsafe: document.unsafeReferences,
    },
  };
}

/** Reassemble a parsed document into canonical Markdown text. */
export function renderMarkdown(document: ParsedDocument): string {
  return `${serializeFrontmatter(document.frontmatter)}\n${document.body}\n`;
}

export { parseFrontmatter, serializeFrontmatter } from './frontmatter.ts';
export { extractReferences, extractLinks, extractImages, validateDecodedText } from './markdown.ts';
export { checkUrl, isSafeUrl } from './urls.ts';
