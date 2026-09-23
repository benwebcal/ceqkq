/** Shared data structures for the article corpus and its index. */

export interface ArticleEntry {
  /** Exact file name inside content/articles, including the .md extension. */
  filename: string;
  /** Headline extracted from the file name (before the first colon separator). */
  title: string;
  /** Topic portion of the file name, when a colon separator is present. */
  topic: string;
  /** Publisher/source suffix after the last hyphen, when present. */
  source: string;
  /** File size in bytes. */
  bytes: number;
  /** Number of lines in the file. */
  lines: number;
}

export interface ArticleIndex {
  version: number;
  count: number;
  articles: ArticleEntry[];
}

export interface ValidationResult {
  ok: boolean;
  issues: string[];
}
