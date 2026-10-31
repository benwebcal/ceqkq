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

