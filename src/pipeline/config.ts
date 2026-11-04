/** Load and validate configurable content rules from config/content-rules.json. */

import fs from 'node:fs';
import path from 'node:path';
import { PROJECT_ROOT } from '../core/paths.ts';
import type { ContentRules, FilenameRules, LinkRules, SanitizeRules } from './types.ts';

export const DEFAULT_RULES_FILE = path.join(PROJECT_ROOT, 'config', 'content-rules.json');

/** Built-in fallback values for optional rule sections. */
export const DEFAULT_FILENAME_RULES: FilenameRules = {
  pattern: '^\\{?(\\d{4})([^：:]*)[：:](.+)-([^-]+)\\.md$',
  extension: '.md',
  maxLength: 180,
  forbiddenChars: '<>:"\\|?*\u0000-\u001f',
  forbiddenNames: ['.md', 'index.json', 'catalog.md'],
  requireBracePrefix: true,
};

export const DEFAULT_SANITIZE_RULES: SanitizeRules = {
  stripTags: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'math', 'template', 'noscript'],
  allowedTags: ['p', 'br', 'strong', 'em', 'b', 'i', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'img', 'hr', 'span'],
  allowedAttributes: { a: ['href', 'title', 'rel'], img: ['src', 'alt', 'title'] },
  maxHtmlLength: 200000,
  stripComments: true,
  collapseBlankLines: true,
};

export const DEFAULT_LINK_RULES: LinkRules = {
  allowedLinkSchemes: ['http', 'https', 'mailto'],
  allowedImageSchemes: ['http', 'https'],
  allowedDomains: [],
  blockedDomains: [],
  allowRelative: true,
  allowFragments: true,
  addRelNoFollow: true,
  onUnsafe: 'strip',
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function requireString(object: Record<string, unknown>, key: string, where: string): string {
  if (typeof object[key] !== 'string') {
    throw new Error(`Content rules "${where}.${key}" must be a string`);
  }
  return object[key] as string;
}

function requireInteger(object: Record<string, unknown>, key: string, where: string): number {
  if (typeof object[key] !== 'number' || !Number.isInteger(object[key])) {
    throw new Error(`Content rules "${where}.${key}" must be an integer`);
  }
  return object[key] as number;
}

function requireStringArray(object: Record<string, unknown>, key: string, where: string): string[] {
  const value = object[key];
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`Content rules "${where}.${key}" must be an array of strings`);
  }
  return value as string[];
}

function parseFilenameRules(raw: unknown): FilenameRules {
  const defaults = DEFAULT_FILENAME_RULES;
  if (raw === undefined) return { ...defaults };
  if (!isObject(raw)) throw new Error('Content rules "filename" must be an object');
  const rules: FilenameRules = {
    pattern: raw.pattern === undefined ? defaults.pattern : requireString(raw, 'pattern', 'filename'),
    extension: raw.extension === undefined ? defaults.extension : requireString(raw, 'extension', 'filename'),
    maxLength: raw.maxLength === undefined ? defaults.maxLength : requireInteger(raw, 'maxLength', 'filename'),
    forbiddenChars: raw.forbiddenChars === undefined ? defaults.forbiddenChars : requireString(raw, 'forbiddenChars', 'filename'),
    forbiddenNames: raw.forbiddenNames === undefined ? [...defaults.forbiddenNames] : requireStringArray(raw, 'forbiddenNames', 'filename'),
    requireBracePrefix: raw.requireBracePrefix === undefined
      ? defaults.requireBracePrefix
      : typeof raw.requireBracePrefix === 'boolean'
        ? raw.requireBracePrefix
        : (() => { throw new Error('Content rules "filename.requireBracePrefix" must be a boolean'); })(),
  };
  if (rules.maxLength < 10) throw new Error('Content rules "filename.maxLength" is too small');
  try {
    new RegExp(rules.pattern, 'u');
  } catch (error) {
    throw new Error(`Invalid filename.pattern: ${(error as Error).message}`);
  }
  return rules;
}

function parseSanitizeRules(raw: unknown): SanitizeRules {
  const defaults = DEFAULT_SANITIZE_RULES;
  if (raw === undefined) return { ...defaults, allowedAttributes: { ...defaults.allowedAttributes } };
  if (!isObject(raw)) throw new Error('Content rules "sanitize" must be an object');
  const attributes: Record<string, string[]> = {};
  if (raw.allowedAttributes !== undefined) {
    if (!isObject(raw.allowedAttributes)) {
      throw new Error('Content rules "sanitize.allowedAttributes" must be an object');
    }
    for (const [tag, list] of Object.entries(raw.allowedAttributes)) {
      if (!Array.isArray(list) || list.some((item) => typeof item !== 'string')) {
        throw new Error(`Content rules "sanitize.allowedAttributes.${tag}" must be an array of strings`);
      }
      attributes[tag.toLowerCase()] = (list as string[]).map((item) => item.toLowerCase());
    }
  } else {
    Object.assign(attributes, defaults.allowedAttributes);
  }
  const rules: SanitizeRules = {
    stripTags: raw.stripTags === undefined ? [...defaults.stripTags] : requireStringArray(raw, 'stripTags', 'sanitize').map((t) => t.toLowerCase()),
    allowedTags: raw.allowedTags === undefined ? [...defaults.allowedTags] : requireStringArray(raw, 'allowedTags', 'sanitize').map((t) => t.toLowerCase()),
    allowedAttributes: attributes,
    maxHtmlLength: raw.maxHtmlLength === undefined ? defaults.maxHtmlLength : requireInteger(raw, 'maxHtmlLength', 'sanitize'),
    stripComments: raw.stripComments === undefined ? defaults.stripComments : typeof raw.stripComments === 'boolean' ? raw.stripComments : (() => { throw new Error('Content rules "sanitize.stripComments" must be a boolean'); })(),
    collapseBlankLines: raw.collapseBlankLines === undefined ? defaults.collapseBlankLines : typeof raw.collapseBlankLines === 'boolean' ? raw.collapseBlankLines : (() => { throw new Error('Content rules "sanitize.collapseBlankLines" must be a boolean'); })(),
  };
  if (rules.maxHtmlLength < 1) throw new Error('Content rules "sanitize.maxHtmlLength" must be positive');
  return rules;
}

function parseLinkRules(raw: unknown): LinkRules {
  const defaults = DEFAULT_LINK_RULES;
  if (raw === undefined) return { ...defaults, allowedDomains: [...defaults.allowedDomains], blockedDomains: [...defaults.blockedDomains] };
  if (!isObject(raw)) throw new Error('Content rules "links" must be an object');
  const bool = (key: 'allowRelative' | 'allowFragments' | 'addRelNoFollow'): boolean => {
    if (raw[key] === undefined) return defaults[key];
    if (typeof raw[key] !== 'boolean') throw new Error(`Content rules "links.${key}" must be a boolean`);
    return raw[key] as boolean;
  };
  const onUnsafe = raw.onUnsafe === undefined ? defaults.onUnsafe : raw.onUnsafe;
  if (onUnsafe !== 'strip' && onUnsafe !== 'error') {
    throw new Error('Content rules "links.onUnsafe" must be "strip" or "error"');
  }
  return {
    allowedLinkSchemes: raw.allowedLinkSchemes === undefined ? [...defaults.allowedLinkSchemes] : requireStringArray(raw, 'allowedLinkSchemes', 'links').map((s) => s.toLowerCase()),
    allowedImageSchemes: raw.allowedImageSchemes === undefined ? [...defaults.allowedImageSchemes] : requireStringArray(raw, 'allowedImageSchemes', 'links').map((s) => s.toLowerCase()),
    allowedDomains: raw.allowedDomains === undefined ? [] : requireStringArray(raw, 'allowedDomains', 'links').map((s) => s.toLowerCase()),
    blockedDomains: raw.blockedDomains === undefined ? [] : requireStringArray(raw, 'blockedDomains', 'links').map((s) => s.toLowerCase()),
    allowRelative: bool('allowRelative'),
    allowFragments: bool('allowFragments'),
    addRelNoFollow: bool('addRelNoFollow'),
    onUnsafe,
  };
}

/** Validate a parsed content-rules object, filling defaults for optional sections. */
export function normalizeContentRules(parsed: unknown): ContentRules {
  if (!isObject(parsed)) {
    throw new Error('Content rules must be a JSON object');
  }
  if (parsed.version !== 1 && parsed.version !== 2) {
    throw new Error(`Unsupported content rules version: ${String(parsed.version)}`);
  }
  if (!isObject(parsed.categories)) {
    throw new Error('Content rules "categories" must be an object');
  }
  for (const field of ['defaultCategory', 'siteSuffixPattern', 'forbiddenFilenameChars'] as const) {
    requireString(parsed, field, 'root');
  }
  for (const field of ['minYear', 'maxYear', 'defaultYear', 'minSourceLength', 'maxSlugLength'] as const) {
    requireInteger(parsed, field, 'root');
  }
  const siteSuffixes = requireStringArray(parsed, 'siteSuffixes', 'root');
  const genericSources = requireStringArray(parsed, 'genericSources', 'root');
  const categories = parsed.categories as Record<string, unknown>;
  for (const [key, value] of Object.entries(categories)) {
    if (typeof value !== 'string' || value.trim().length === 0 || typeof key !== 'string') {
      throw new Error(`Content rules "categories.${key}" must be a non-empty string`);
    }
  }
  const categoryValues = Object.values(categories) as string[];
  const allowedCategories = parsed.allowedCategories === undefined
    ? [...new Set([...categoryValues, parsed.defaultCategory as string])]
    : requireStringArray(parsed, 'allowedCategories', 'root');
  if (!allowedCategories.includes(parsed.defaultCategory as string)) {
    allowedCategories.push(parsed.defaultCategory as string);
  }
  const minYear = parsed.minYear as number;
  const maxYear = parsed.maxYear as number;
  const defaultYear = parsed.defaultYear as number;
  if (minYear > maxYear || defaultYear < minYear || defaultYear > maxYear) {
    throw new Error('Content rules year bounds are inconsistent');
  }
  try {
    new RegExp(parsed.siteSuffixPattern as string, 'u');
  } catch (error) {
    throw new Error(`Invalid siteSuffixPattern: ${(error as Error).message}`);
  }
  return {
    version: parsed.version,
    categories: categories as Record<string, string>,
    defaultCategory: parsed.defaultCategory as string,
    allowedCategories: [...new Set(allowedCategories)],
    minYear,
    maxYear,
    defaultYear,
    siteSuffixes,
    genericSources,
    siteSuffixPattern: parsed.siteSuffixPattern as string,
    minSourceLength: parsed.minSourceLength as number,
    maxSlugLength: parsed.maxSlugLength as number,
    forbiddenFilenameChars: parsed.forbiddenFilenameChars as string,
    filename: parseFilenameRules(parsed.filename),
    sanitize: parseSanitizeRules(parsed.sanitize),
    links: parseLinkRules(parsed.links),
  };
}

/** Read content rules from disk, checking required fields and types. */
export function loadContentRules(rulesFile: string = DEFAULT_RULES_FILE): ContentRules {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(rulesFile, 'utf8'));
  } catch (error) {
    throw new Error(`Cannot read content rules: ${(error as Error).message}`);
  }
  return normalizeContentRules(parsed);
}

let cachedRules: ContentRules | undefined;

/** Return the default rules, loaded once per process. */
export function getContentRules(): ContentRules {
  if (!cachedRules) cachedRules = loadContentRules();
  return cachedRules;
}

/** Clear the in-process rules cache (primarily for tests). */
export function clearContentRulesCache(): void {
  cachedRules = undefined;
}
