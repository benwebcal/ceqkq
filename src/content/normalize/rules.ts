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
