#!/usr/bin/env node
/** Validate layout, corpus integrity, and the generated index. */

import process from 'node:process';
import { validateCorpus, validateLayout } from '../src/core/validation.ts';
import { PROJECT_ROOT } from '../src/core/paths.ts';

function main() {
  const layoutIssues = validateLayout(PROJECT_ROOT);
  if (layoutIssues.length > 0) {
    console.error('Layout check failed:');
    for (const issue of layoutIssues) console.error(`  - ${issue}`);
    process.exitCode = 1;
    return;
  }
  const result = validateCorpus(PROJECT_ROOT);
  if (!result.ok) {
    console.error(`Corpus check failed (${result.issues.length} issue(s)):`);
    for (const issue of result.issues.slice(0, 50)) console.error(`  - ${issue}`);
    if (result.issues.length > 50) console.error(`  ... and ${result.issues.length - 50} more`);
    process.exitCode = 1;
    return;
  }
  console.log(`Layout and corpus check passed (${result.issues.length} issues).`);
}

main();
