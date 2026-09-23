#!/usr/bin/env node
/** Emit a deterministic markdown catalog from the article index. */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { ARTICLES_DIR, CONTENT_DIR, PROJECT_ROOT } from '../src/core/paths.ts';
import { readIndex } from '../src/core/index.ts';
import { validateIndex } from '../src/core/validation.ts';

export function renderCatalog(index) {
  const lines = [
    '# Article Catalog',
    '',
    `Total articles: ${index.count}`,
    '',
    '| # | Title | Source | File |',
    '| --- | --- | --- | --- |',
  ];
  index.articles.forEach((article, position) => {
    const title = article.title.replace(/\|/g, '\\|');
    const source = article.source.replace(/\|/g, '\\|');
    lines.push(`| ${position + 1} | ${title} | ${source} | [${article.filename}](articles/${encodeURIComponent(article.filename)}) |`);
  });
  return `${lines.join('\n')}\n`;
}

function main() {
  const index = readIndex(path.join(ARTICLES_DIR, 'index.json'));
  const filenames = fs.readdirSync(ARTICLES_DIR).filter((name) => name.toLowerCase().endsWith('.md'));
  const issues = validateIndex(index, filenames);
  if (issues.length > 0) {
    console.error('Cannot render docs, index is invalid:');
    for (const issue of issues.slice(0, 20)) console.error(`  - ${issue}`);
    process.exitCode = 1;
    return;
  }
  const out = path.join(CONTENT_DIR, 'CATALOG.md');
  fs.writeFileSync(out, renderCatalog(index), 'utf8');
  console.log(`Wrote ${path.relative(PROJECT_ROOT, out)} with ${index.count} entries.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
