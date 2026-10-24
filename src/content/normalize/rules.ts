/** Load and validate the configurable content normalization rules. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface ContentRules {
  version: number;
  categories: Record<string, string>;
  defaultCategory: string;
  minYear: number;
  maxYear: number;
  defaultYear: number;
  siteSuffixes: string[];
  genericSources: string[];
  siteSuffixPattern: string;
  minSourceLength: number;
  maxSlugLength: number;
  forbiddenFilenameChars: string;
}

export const DEFAULT_RULES_FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'config',
  'content-rules.json',
);

/** Read content rules from disk, checking required fields and types. */
export function loadContentRules(rulesFile: string = DEFAULT_RULES_FILE): ContentRules {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(rulesFile, 'utf8'));
  } catch (error) {
    throw new Error(`Cannot read content rules: ${(error as Error).message}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Content rules must be a JSON object');
  }
  const rules = parsed as Partial<ContentRules>;
  if (rules.version !== 1) {
    throw new Error(`Unsupported content rules version: ${String(rules.version)}`);
  }
  if (!rules.categories || typeof rules.categories !== 'object' || Array.isArray(rules.categories)) {
    throw new Error('Content rules "categories" must be an object');
  }
  for (const field of ['defaultCategory', 'siteSuffixPattern', 'forbiddenFilenameChars'] as const) {
    if (typeof rules[field] !== 'string') {
      throw new Error(`Content rules "${field}" must be a string`);
    }
  }
  for (const field of ['minYear', 'maxYear', 'defaultYear', 'minSourceLength', 'maxSlugLength'] as const) {
    if (typeof rules[field] !== 'number' || !Number.isInteger(rules[field])) {
      throw new Error(`Content rules "${field}" must be an integer`);
    }
  }
  for (const field of ['siteSuffixes', 'genericSources'] as const) {
    if (!Array.isArray(rules[field]) || rules[field].some((item) => typeof item !== 'string')) {
      throw new Error(`Content rules "${field}" must be an array of strings`);
    }
  }
  if (rules.minYear > rules.maxYear || rules.defaultYear < rules.minYear || rules.defaultYear > rules.maxYear) {
    throw new Error('Content rules year bounds are inconsistent');
  }
  try {
    new RegExp(rules.siteSuffixPattern);
  } catch (error) {
    throw new Error(`Invalid siteSuffixPattern: ${(error as Error).message}`);
  }
  return rules as ContentRules;
}

let cachedRules: ContentRules | undefined;

/** Return the default rules, loaded once per process. */
export function getContentRules(): ContentRules {
  if (!cachedRules) cachedRules = loadContentRules();
  return cachedRules;
}
