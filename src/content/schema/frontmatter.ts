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
