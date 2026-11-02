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
