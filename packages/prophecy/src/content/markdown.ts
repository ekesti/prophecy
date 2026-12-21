import { parseMarkdown } from 'comark'
import type { ComarkPlugin } from 'comark'
import toml from 'comark-toml'

export interface ParseMarkdownOptions {
  readonly plugins?: readonly ComarkPlugin[]
}

export function parse_markdown(
  source: string,
  options: ParseMarkdownOptions = {},
) {
  return parseMarkdown(source, {
    autoClose: false,
    plugins: [toml(), ...(options.plugins ?? [])],
  })
}
