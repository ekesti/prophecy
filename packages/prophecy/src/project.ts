import { resolve } from 'node:path'

import { parse as parse_toml } from 'smol-toml'

export interface Project {
  readonly root: string
  readonly config: string
  readonly content: string
}

/**
 * Resolves the folders and files of a site from the CLI inputs.
 */
export function locate(dir: string, config: string): Project {
  const root = resolve(dir)

  return {
    root,
    config: resolve(root, config),
    content: resolve(root, 'content'),
  }
}

/**
 * Reads the spec file as TOML; throws `TomlError` on malformed input.
 */
export async function read_spec(
  project: Project,
): Promise<Record<string, unknown>> {
  const file = Bun.file(project.config)

  if (!(await file.exists())) {
    throw new Error(`Spec not found: ${project.config}`)
  }

  return parse_toml(await file.text())
}
