#!/usr/bin/env node
/** Move root markdown articles into content/articles and build index.json. */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { ARTICLES_DIR, PROJECT_ROOT, ROOT_DOC_FILES, isMarkdownFile } from '../src/core/paths.ts';
import { buildIndex, writeIndex } from '../src/core/index.ts';
import { validateArticleName, validateArticleContent } from '../src/core/validation.ts';

function main() {
  const dryRun = process.argv.includes('--dry-run');
  fs.mkdirSync(ARTICLES_DIR, { recursive: true });
  const rootArticles = fs.readdirSync(PROJECT_ROOT)
    .filter((name) => isMarkdownFile(name) && !ROOT_DOC_FILES.includes(name))
    .sort();
  const issues = [];
  let moved = 0;
  for (const name of rootArticles) {
    issues.push(...validateArticleName(name));
    const src = path.join(PROJECT_ROOT, name);
    if (!fs.statSync(src).isFile()) {
      issues.push(`Not a regular file: ${name}`);
      continue;
    }
    const body = fs.readFileSync(src, 'utf8');
    issues.push(...validateArticleContent(body, name));
    const dst = path.join(ARTICLES_DIR, name);
    if (fs.existsSync(dst)) {
      issues.push(`Destination already exists: ${name}`);
      continue;
    }
    if (!dryRun) {
      fs.renameSync(src, dst);
      moved += 1;
    }
  }
  if (issues.length > 0) {
    console.error('Migration aborted:');
    for (const issue of issues.slice(0, 50)) console.error(`  - ${issue}`);
    process.exitCode = 1;
    return;
  }
  if (dryRun) {
    console.log(`Dry run: ${rootArticles.length} article(s) would be migrated.`);
    return;
  }
  const index = buildIndex(ARTICLES_DIR);
  writeIndex(index);
  console.log(`Migrated ${moved} article(s) and wrote index.json (${index.count} entries).`);
}

main();
