/** Consistent severity levels and process exit codes for CI consumers. */

export const EXIT_CODE_OK = 0;
export const EXIT_CODE_ERROR = 1;
export const EXIT_CODE_USAGE = 2;

export type Severity = 'info' | 'warning' | 'error';

/** Exit code used by the CLI for a given severity: warnings never block CI. */
export function exitCodeForSeverity(severity: Severity): number {
  return severity === 'error' ? EXIT_CODE_ERROR : EXIT_CODE_OK;
}

/** Choose the highest-priority exit code from a set of diagnostics. */
export function exitCodeForDiagnostics(
  diagnostics: readonly { readonly severity: Severity }[],
): number {
  return diagnostics.some((item) => item.severity === 'error') ? EXIT_CODE_ERROR : EXIT_CODE_OK;
}

/** True when diagnostics contain at least one blocking error. */
export function hasBlockingErrors(
  diagnostics: readonly { readonly severity: Severity }[],
): boolean {
  return exitCodeForDiagnostics(diagnostics) !== EXIT_CODE_OK;
}
