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

function splitKeyValue(line: string): [string, string] | null {
  const match = /^([A-Za-z][A-Za-z0-9_-]*)\s*:\s*(.*)$/.exec(line);
  return match ? [match[1], match[2]] : null;
}

function parseInlineList(value: string): string[] {
  const inner = value.trim().replace(/^\[/, '').replace(/\]$/, '');
  if (inner.trim().length === 0) return [];
  return inner.split(',').map((part) => unquote(part.trim())).filter((part) => part.length > 0);
}

/**
 * Parse a YAML-like `---` front matter block from the beginning of a document.
 * Supports scalars, inline arrays, and indented `- item` lists.
 */
export function parseFrontmatter(source: string, file: string): FrontmatterBlock {
  const lines = source.split(/\r\n|\n|\r/);
  let startLine = 1;
  while (startLine <= lines.length && lines[startLine - 1].trim().length === 0) startLine += 1;
  if (startLine > lines.length || lines[startLine - 1].trim() !== FRONTMATTER_DELIMITER) {
    throw new MissingFrontmatterError(file);
  }
  let endLine = -1;
  for (let i = startLine; i < lines.length; i += 1) {
    if (lines[i].trim() === FRONTMATTER_DELIMITER || lines[i].trim() === '...') {
      endLine = i + 1;
      break;
    }
  }
  if (endLine < 0) {
    throw new MissingFrontmatterError(file);
  }

  const record: Record<string, unknown> = {};
  let currentListKey: string | null = null;
  for (let lineNo = startLine + 1; lineNo < endLine; lineNo += 1) {
    const line = lines[lineNo - 1];
    if (line.trim().length === 0) continue;
    const listItem = /^\s+-\s+(.*)$/.exec(line);
    if (listItem) {
      if (!currentListKey) {
        throw new InvalidFrontmatterError(file, `Unexpected list item outside a field: ${line.trim()}`, lineNo);
      }
      const list = record[currentListKey] as string[];
      list.push(unquote(listItem[1].trim()));
      continue;
    }
    if (/^\s/.test(line)) {
      throw new InvalidFrontmatterError(file, `Unexpected indentation in front matter: ${line.trim()}`, lineNo);
    }
    const pair = splitKeyValue(line);
    if (!pair) {
      throw new InvalidFrontmatterError(file, `Malformed front matter line: ${line.trim()}`, lineNo);
    }
    const [key, rawValue] = pair;
    currentListKey = null;
    if (rawValue.trim().length === 0) {
      record[key] = [];
      currentListKey = key;
    } else if (rawValue.trim().startsWith('[')) {
      record[key] = parseInlineList(rawValue);
    } else {
      record[key] = parseScalar(rawValue);
    }
  }

  const frontmatter = validateFrontmatterRecord(record, file, startLine);
  return { frontmatter, lineCount: endLine - startLine + 1, startLine };
}
