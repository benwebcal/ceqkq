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

export function validateContent(options = {}) {
  const baseDir = path.resolve(options.dir ?? ARTICLES_DIR);
  if (!fs.existsSync(baseDir) || !fs.statSync(baseDir).isDirectory()) {
    return {
      ok: false,
      files: 0,
      documents: 0,
      summary: { errors: 1, warnings: 0, files: 1 },
      diagnostics: [{
        file: baseDir,
        code: 'UNREADABLE_FILE',
        severity: 'error',
        message: `Content directory does not exist: ${baseDir}`,
      }],
    };
  }
  let files;
  try {
    files = listMarkdownFiles(baseDir);
  } catch (error) {
    return {
      ok: false,
      files: 0,
      documents: 0,
      summary: { errors: 1, warnings: 0, files: 1 },
      diagnostics: [error.toDiagnostic()],
    };
  }
  const display = (file) => options.relative === false
    ? file
    : path.relative(PROJECT_ROOT, file).split(path.sep).join('/');
  const result = loadMarkdownDirectory(baseDir, { strictUrls: options.strictUrls === true });
  const diagnostics = result.diagnostics.map((item) => ({ ...item, file: display(item.file) }));
  const documents = result.documents.length;
  if (options.strictUrls) {
    for (const document of result.documents) {
      for (const ref of document.unsafeReferences) {
        diagnostics.push({
          file: display(document.file),
          line: ref.line,
          code: 'UNSAFE_URL',
          severity: 'error',
          message: `Unsafe ${ref.kind} URL "${ref.url}": ${ref.check.reason ?? 'disallowed'}`,
        });
      }
    }
  }
  diagnostics.sort((a, b) => {
    const fileOrder = a.file < b.file ? -1 : a.file > b.file ? 1 : 0;
    if (fileOrder !== 0) return fileOrder;
    return (a.line ?? 0) - (b.line ?? 0);
  });
  const summary = summarizeDiagnostics(diagnostics);
  const filesWithErrors = new Set(diagnostics.filter((d) => d.severity === 'error').map((d) => d.file));
  return {
    ok: summary.errors === 0,
    files: files.length,
    documents,
    summary,
    diagnostics,
    filesWithErrors: filesWithErrors.size,
  };
}

export function formatReport(result) {
  const lines = [];
  if (result.diagnostics.length > 0) {
    lines.push(...formatDiagnostics(result.diagnostics));
  }
  lines.push(
    `Checked ${result.files} file(s): ${result.documents} parsed, ` +
    `${result.summary.errors} error(s), ${result.summary.warnings} warning(s) ` +
    `across ${result.summary.files} file(s).`,
  );
  return lines.join('\n');
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`Invalid arguments: ${(error).message}`);
    console.error('Usage: node scripts/validate-content.mjs [--dir <path>] [--strict-urls] [--absolute] [--quiet]');
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log([
      'Usage: node scripts/validate-content.mjs [options] [<dir>]',
      '',
      'Validate Markdown files for UTF-8, front matter, duplicate slugs, and safe URLs.',
      '  -d, --dir <path>   Directory to inspect (default: content/articles)',
      '      --strict-urls  Treat unsafe link/image URLs as errors',
      '      --absolute     Show absolute paths in diagnostics',
      '  -q, --quiet        Only print the summary line',
      '  -h, --help         Show this help',
    ].join('\n'));
    return;
  }
  const result = validateContent(options);
  if (!options.quiet && result.diagnostics.length > 0) {
    for (const line of formatDiagnostics(result.diagnostics)) console.error(line);
  }
  if (!options.quiet) {
    console.log(
      `Checked ${result.files} file(s): ${result.documents} parsed, ` +
      `${result.summary.errors} error(s), ${result.summary.warnings} warning(s) ` +
      `across ${result.summary.files} file(s).`,
    );
  }
  if (!result.ok) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

import { fileURLToPath } from 'node:url';
