### comark-toml

A [Comark](https://comark.dev/) plugin for TOML [frontmatter](https://comark.dev/plugins/defaults/frontmatter) and component [block props](https://comark.dev/syntax/components#properties-block-props).

#### Install

Vendored in the Prophecy workspace from [caelyreth/comark-toml](https://github.com/caelyreth/comark-toml) and updated for Comark 0.10. Depend on it with `"comark-toml": "workspace:*"`.

`comark` is a peer dependency and must be installed by the consuming project.

#### Example

```ts
import { parseMarkdown } from 'comark'
import toml from 'comark-toml'

const document = await parseMarkdown(content, { plugins: [toml()] })
```

```md
+++
title = "Hello, TOML"
published = true
tags = ["comark", "toml"]

[author]
name = "Ada"
+++

# Hello
```

Component props also support fenced TOML blocks:

```md
::card
+++
title = "A component"
+++

Content
::
```

#### Notes

- Document TOML frontmatter must start with `+++`; Comark's native `---` YAML frontmatter remains available.
- Use either TOML or YAML frontmatter for a document. They are not merged.
- Frontmatter-style TOML props (`+++`) must appear immediately after a component opener. Fenced props support both backticks and tildes.
- Non-string prop values are bound as `:key` with a JSON payload, the same as Comark's YAML block props, so renderers restore numbers, booleans, arrays and tables. Strings stay plain and `class` is joined.
- Comark's `autoClose` (on by default) runs before plugins and can heal malformed TOML, such as an unterminated array, so it parses instead of throwing. Pass `autoClose: false` when parsing authored content that should fail loudly.
- If TOML frontmatter is followed immediately by YAML frontmatter, Comark consumes the YAML block too, but `comark-toml` restores TOML as the final document frontmatter. The YAML block is removed rather than merged or rendered.

#### License

Copyright © 2026 Yu

Open sourced under [MIT license](./LICENSE).
