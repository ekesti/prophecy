export type Level = 'error' | 'warn'

/**
 * A problem found in a site, located by file and, for specs, key path.
 */
export interface Diagnostic {
  readonly level: Level
  readonly message: string
  /**
   * Path relative to the site root.
   */
  readonly file?: string
  /**
   * Dotted key path inside a TOML file.
   */
  readonly path?: string
}

export function error(
  message: string,
  where: Omit<Diagnostic, 'level' | 'message'> = {},
): Diagnostic {
  return { level: 'error', message, ...where }
}

export function warn(
  message: string,
  where: Omit<Diagnostic, 'level' | 'message'> = {},
): Diagnostic {
  return { level: 'warn', message, ...where }
}

export function has_errors(diagnostics: readonly Diagnostic[]): boolean {
  return diagnostics.some(({ level }) => level === 'error')
}
