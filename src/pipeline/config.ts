/** Load and validate configurable content rules from config/content-rules.json. */

import fs from 'node:fs';
import path from 'node:path';
import { PROJECT_ROOT } from '../core/paths.ts';
import type { ContentRules, FilenameRules, LinkRules, SanitizeRules } from './types.ts';

export const DEFAULT_RULES_FILE = path.join(PROJECT_ROOT, 'config', 'content-rules.json');

/** Built-in fallback values for optional rule sections. */
