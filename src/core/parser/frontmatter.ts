/** Front matter parsing and strict field validation for Markdown documents. */

import { InvalidFrontmatterError, MissingFrontmatterError } from '../errors/content-errors.ts';
import { isFrontmatterStatus } from '../../content/schema/frontmatter.ts';
import type { Frontmatter, FrontmatterStatus } from '../../content/schema/frontmatter.ts';

export const FRONTMATTER_DELIMITER = '---';

export interface FrontmatterBlock {
  /** Parsed record. */
  frontmatter: Frontmatter;
  /** Number of lines occupied by the opening delimiter, body, and closing delimiter. */
  lineCount: number;
  /** One-based line number where the front matter begins. */
  startLine: number;
}

function parseScalar(value: string): string | number | boolean | null {
  const trimmed = value.trim();
  if (trimmed === 'null' || trimmed === '~') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+$/.test(trimmed)) return Number(trimmed);
  return unquote(trimmed);
}

function unquote(value: string): string {
  if ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")) && value.length >= 2) {
    return value.slice(1, -1);
  }
  return value;
}
