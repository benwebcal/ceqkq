/** Consistent severity levels and process exit codes for CI consumers. */

export const EXIT_CODE_OK = 0;
export const EXIT_CODE_ERROR = 1;
export const EXIT_CODE_USAGE = 2;

export type Severity = 'info' | 'warning' | 'error';

/** Exit code used by the CLI for a given severity: warnings never block CI. */
export function exitCodeForSeverity(severity: Severity): number {
  return severity === 'error' ? EXIT_CODE_ERROR : EXIT_CODE_OK;
}
