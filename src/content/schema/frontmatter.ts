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
