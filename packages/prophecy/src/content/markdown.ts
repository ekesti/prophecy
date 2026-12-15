import { parseMarkdown } from 'comark'

import toml from '#toml'

export function parse_markdown(source: string) {
  return parseMarkdown(source, { autoClose: false, plugins: [toml()] })
}
