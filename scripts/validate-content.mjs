#!/usr/bin/env node
/** Emit file-level diagnostics for Markdown content: decoding, front matter, slugs, and URLs. */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { ARTICLES_DIR, PROJECT_ROOT } from '../src/core/paths.ts';
import { loadMarkdownDirectory, listMarkdownFiles } from '../src/core/loader/index.ts';
import { formatDiagnostics, summarizeDiagnostics } from '../src/core/errors/content-errors.ts';

export function parseArgs(argv) {
  const options = { dir: null, relative: true, strictUrls: false, quiet: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--strict-urls') options.strictUrls = true;
    else if (arg === '--quiet' || arg === '-q') options.quiet = true;
    else if (arg === '--absolute') options.relative = false;
    else if (arg === '--dir' || arg === '-d') {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${arg}`);
      options.dir = argv[++i];
    } else if (arg.startsWith('--dir=')) options.dir = arg.slice('--dir='.length);
    else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
    else if (options.dir === null) options.dir = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (options.dir === null) options.dir = ARTICLES_DIR;
  return options;
}

