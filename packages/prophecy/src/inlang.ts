import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'

import type { Spec } from '#src/spec/schema.ts'

/**
 * Inlang plugin that reads `messages/<locale>.json`.
 */
export const MESSAGE_FORMAT_MODULE =
  'https://cdn.jsdelivr.net/npm/@inlang/plugin-message-format@4.6.4/dist/index.js'

export interface InlangSettings {
  readonly '$schema': string
  readonly 'baseLocale': string
  readonly 'locales': readonly string[]
  readonly 'modules': readonly string[]
  readonly 'plugin.inlang.messageFormat': { readonly pathPattern: string }
}

/**
 * Inlang project settings derived from the spec, so locales are written
 * once in `prophecy.toml`.
 *
 * @param path_pattern - Message files, relative to the project folder's
 *   parent, with `{locale}` in place of the locale
 */
export function inlang_settings(
  spec: Spec,
  path_pattern: string,
): InlangSettings {
  return {
    '$schema': 'https://inlang.com/schema/project-settings',
    'baseLocale': spec.i18n.default,
    'locales': spec.i18n.locales,
    'modules': [MESSAGE_FORMAT_MODULE],
    'plugin.inlang.messageFormat': { pathPattern: path_pattern },
  }
}

/**
 * Paraglide URL patterns matching `path_of`: the default locale is
 * unprefixed, every other locale lives under `/<locale>/`.
 */
export function url_patterns(spec: Spec) {
  const { locales, default: base } = spec.i18n

  return [
    {
      pattern: ':protocol://:domain(.*)::port?/:path(.*)?',
      localized: locales
        .filter((locale) => locale !== base)
        .map((locale): [string, string] => [
          locale,
          `:protocol://:domain(.*)::port?/${locale}/:path(.*)?`,
        ])
        .concat([[base, ':protocol://:domain(.*)::port?/:path(.*)?']]),
    },
  ]
}

export interface InlangProject {
  /**
   * Project folder to write, e.g. `.prophecy/project.inlang`.
   */
  readonly project: string
  /**
   * Folder holding `<locale>.json` message files, e.g. `messages`.
   */
  readonly messages: string
}

/**
 * Writes the inlang project for a spec. Message paths are made relative to
 * the project's parent folder, which is how inlang reads them.
 */
export async function write_inlang_project(
  spec: Spec,
  { project, messages }: InlangProject,
): Promise<void> {
  const from = dirname(project)
  const pattern = relative(from, join(messages, '{locale}.json'))
  const settings = inlang_settings(
    spec,
    pattern.startsWith('.') ? pattern : `./${pattern}`,
  )

  await mkdir(project, { recursive: true })
  await writeFile(
    join(project, 'settings.json'),
    `${JSON.stringify(settings, null, 2)}\n`,
  )
}
