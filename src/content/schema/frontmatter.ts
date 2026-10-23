/** Common front-matter schema shared by metadata normalizers and migration reports. */

export const FRONTMATTER_VERSION = 1;

/** Fields that make up the normalized metadata record of an article. */
export const FRONTMATTER_FIELDS = [
  'title',
  'slug',
  'category',
  'source',
  'year',
  'tags',
  'status',
] as const;

export type FrontmatterField = (typeof FRONTMATTER_FIELDS)[number];

export type FrontmatterStatus = 'draft' | 'published' | 'review';

export const FRONTMATTER_STATUSES: readonly FrontmatterStatus[] = [
  'draft',
  'published',
  'review',
];

/** Normalized front-matter record for a single article. */
export interface Frontmatter {
  /** Human-readable headline without markup, site suffixes, or wrapper braces. */
  title: string;
  /** Lowercase, filesystem-safe identifier derived from the title. */
  slug: string;
  /** Editorial category inferred from the headline prefix. */
  category: string;
  /** Publisher or site suffix stripped from the headline. */
  source: string;
  /** Four-digit publication year, or null when unknown/invalid. */
  year: number | null;
  /** Lowercase, de-duplicated keyword tags. */
  tags: string[];
  /** Review state; 'review' flags ambiguous or manually checked records. */
  status: FrontmatterStatus;
}

/** Issue codes emitted by the normalizer and migration report. */
export type NormalizationIssueCode =
  | 'missing-title'
  | 'brace-removed'
  | 'colon-separated'
  | 'unescaped-colon'
  | 'site-suffix-removed'
  | 'year-missing'
  | 'year-suspicious'
  | 'slug-empty'
  | 'slug-collision';

export interface NormalizationIssue {
  code: NormalizationIssueCode;
  message: string;
}

/** A single row of the front-matter migration review report. */
export interface ReviewRow {
  filename: string;
  originalStem: string;
  frontmatter: Frontmatter;
  issues: NormalizationIssue[];
  proposedFilename: string;
}

export interface MigrationReport {
  version: number;
  generatedAt: string;
  total: number;
  autoNormalizable: number;
  needsReview: number;
  entries: ReviewRow[];
}

/** Check whether a value is a supported front-matter status. */
export function isFrontmatterStatus(value: unknown): value is FrontmatterStatus {
  return typeof value === 'string' && FRONTMATTER_STATUSES.includes(value as FrontmatterStatus);
}

/** Validate a candidate Frontmatter object, returning human-readable issues. */
export function validateFrontmatter(value: unknown): string[] {
  const issues: string[] = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return ['Front-matter must be an object'];
  }
  const record = value as Partial<Frontmatter>;
  if (typeof record.title !== 'string' || record.title.trim().length === 0) {
    issues.push('title must be a non-empty string');
  }
  if (typeof record.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.slug)) {
    issues.push('slug must be a lowercase hyphenated identifier');
  }
  if (typeof record.category !== 'string' || record.category.trim().length === 0) {
    issues.push('category must be a non-empty string');
  }
  if (typeof record.source !== 'string') {
    issues.push('source must be a string');
  }
  if (record.year !== null && (typeof record.year !== 'number' || !Number.isInteger(record.year) ||
      record.year < 1900 || record.year > 2100)) {
    issues.push('year must be null or an integer between 1900 and 2100');
  }
  if (!Array.isArray(record.tags) || record.tags.some((tag) => typeof tag !== 'string' || tag.length === 0)) {
    issues.push('tags must be an array of non-empty strings');
  }
  if (!isFrontmatterStatus(record.status)) {
    issues.push(`status must be one of ${FRONTMATTER_STATUSES.join(', ')}`);
  }
  return issues;
}
