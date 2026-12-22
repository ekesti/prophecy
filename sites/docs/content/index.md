+++
layout = "landing"
title = "Prophecy"
description = "Zero-code Comark documentation framework powered by TOML and SvelteKit."
+++

::hero
+++
title = "Documentation,\nwithout the plumbing."
lead = "Turn prophecy.toml and Comark Markdown into static docs — with build-time highlighting, Lineform diagrams, search, and AI Markdown endpoints."
install = "bun add -d @ekesti/prophecy"
actions = [
{ label = "Get Started", to = "/guides" },
{ label = "Browse Reference", to = "/reference" },
]
+++

```lineform
@title "Prophecy Workspace"

col gap=2.4 align=center {
  row gap=1.8 align=stretch {
    spec: record "prophecy.toml" color=blue badge="SPEC v1" detail="Single declarative spec for metadata, navigation, theming, and discovery" {
      site: "title, nav"
      theme: "accent, brand"
      vars: "version"
      seo: "llms, markdown"
    }
    docs: record "content/" color=cyan badge="COMARK" detail="Flat single-locale Markdown with typed +++ props and underscore infrastructure" {
      index: "landing"
      guides: "docs"
      _partials: "includes"
      _theme: "user CSS"
    }
  }
  out: group "Compiled Site" badge="ZERO TS" {
    row gap=1.2 align=center {
      html: box "Static HTML" accent detail="Prerendered SvelteKit sheets, sidebar, ToC, Limn & Lineform SVG"
      search: box "Search Chunks" color=yellow detail="Lazy per-locale inverted index with typo tolerance"
      ai: store "AI & SEO" fill=hatch color=green detail="Per-page .md mirrors, llms.txt & sitemap.xml"
    }
  }
}

spec::s -> out.html::n "shell"
docs::s -> out.search::n "index"
docs::s -> out.ai::n "mirrors"
```

::

::chapter
+++
title = "One pipeline from source to browser and agent"
lead = "Write TOML and Comark once. Prophecy compiles static HTML and clean Markdown twins in one pass."
+++

```lineform
@title "Prophecy Architecture"
@variant draft

row gap=2 align=center {
  inputs: group "Authoring Inputs" badge="DATA" {
    col gap=1 align=stretch {
      spec: box "prophecy.toml" color=blue detail="Site metadata, nav, theme, vars, SEO, and footer spec"
      docs: box "content/*.md" color=cyan detail="Comark Markdown with TOML frontmatter and block props"
      ext: box "Plugins & Brands" color=magenta detail="Optional split client/server plugins and brand layers"
    }
  }
  compiler: group "Build Pipeline" badge="CHECK" {
    auto dir=tb gap=1 {
      parse: box "Comark + Limn" accent detail="TOML props, link rewriting, code highlighting, and partials"
      lf: box "Lineform + Mermaid" color=yellow detail="Build-time SSR SVG compilation and caret diagnostics"
      idx: box "Search Index" color=green detail="Per-locale inverted index with CJK n-grams and code symbols"
      parse -> lf
      lf -> idx
    }
  }
  outputs: group "Generated Artifacts" badge="STATIC" {
    col gap=1 align=stretch {
      html: store "Static HTML" fill=hatch color=green detail="Prerendered SvelteKit pages, CSS layers, and lazy search chunks"
      md: store "Per-Page .md" color=blue detail="Clean Markdown twins plus Accept: text/markdown negotiation"
      disco: store "llms.txt & Sitemap" color=cyan detail="llms.txt, llms-full.txt, sitemap.xml, robots.txt, and feed.xml"
    }
  }
}

inputs.spec -> compiler.parse "validate"
inputs.docs -> compiler.parse "parse"
inputs.ext -> compiler.parse "extend"
compiler.lf -> outputs.html "prerender"
compiler.idx -> outputs.html "chunk"
compiler.parse -> outputs.md "mirror"
compiler.parse -> outputs.disco "index"

@step "1. Author" focus=[inputs.spec, inputs.docs, inputs.ext] wires=[inputs.spec->compiler.parse, inputs.docs->compiler.parse, inputs.ext->compiler.parse] caption="Start with prophecy.toml and Markdown — zero src/, vite.config.ts, or tsconfig.json required"
@step "2. Compile & Check" focus=[compiler.parse, compiler.lf, compiler.idx] wires=[compiler.parse->compiler.lf, compiler.lf->compiler.idx] caption="Comark parses TOML props, Limn tokenizes code, Lineform compiles interactive SVG, and search builds an inverted index"
@step "3. Emit Static & AI" focus=[outputs.html, outputs.md, outputs.disco] wires=[compiler.lf->outputs.html, compiler.idx->outputs.html, compiler.parse->outputs.md, compiler.parse->outputs.disco] caption="Serve fast prerendered HTML to browsers and clean Markdown endpoints to AI agents"
```

::

::chapter
+++
title = "Engineered for editorial clarity"
lead = "Neutral defaults, strict pre-build checks, and clean extension hooks."
+++

::directory
+++
cols = 3
items = [
{ title = "Zero-TS Workflow", tag = "SPEC v1", icon = "rocket", to = "/guides", text = "Ship docs from prophecy.toml and Markdown alone. Start flat under content/ and add locales on demand." },
{ title = "Comark + TOML Props", tag = "COMARK", icon = "code", to = "/guides/authoring", text = "Typed +++ props, build-time Limn highlighting, line directives, partials, snippets, and 13+ built-ins." },
{ title = "Lineform Schematics", tag = "SVG", icon = "blocks", to = "/reference/lineform", text = "Interactive, SSR-complete architecture, sequence, state, and packet diagrams inside fenced lineform blocks." },
{ title = "SEO & AI Endpoints", tag = "AI-NATIVE", icon = "bot", to = "/guides/seo-and-ai", text = "Automatic sitemap.xml, robots.txt, JSON-LD, llms.txt, per-page .md mirrors, and Markdown negotiation." },
{ title = "8-Layer CSS & Brands", tag = "LAYERS", icon = "palette", to = "/guides/theming", text = "Ordered @layer rules let brand packages and content/_theme.css override tokens without specificity battles." },
{ title = "Plugins & 11 Slots", tag = "EXTEND", icon = "puzzle", to = "/guides/plugins", text = "Isolated client/server plugins, custom MDC components, page data loaders, and 11 named layout slots." },
]
+++
::

::

::chapter
+++
title = "Quickstart in three files"
lead = "Run prophecy init or write three files by hand. Works with npm, pnpm, yarn, or bun."
columns = 2
+++

:::steps
::step{title="Install and scaffold"}
Create a folder, install `@ekesti/prophecy`, and scaffold `prophecy.toml`, `content/index.md`, and `package.json`:

```bash
mkdir my-docs && cd my-docs
bun add -d @ekesti/prophecy
bun run prophecy init --title "My Docs"
```

::

::step{title="Validate strictly"}
Check TOML schemas, nav order, links, `#anchors`, assets, MDC tags, and diagrams before building:

```bash
bun run prophecy check --strict
```

::

::step{title="Develop and ship"}
Start the local dev server with Markdown HMR, or build production static HTML into `build/`:

```bash
bun run dev
bun run build
```

::
:::

::code-group

```toml [prophecy.toml]
#:schema ./node_modules/@ekesti/prophecy/schema/prophecy.schema.json
prophecy = 1

[site]
id = "my-docs"
title = "My Docs"
description = "Documentation powered by Prophecy."
preset = "docs"

[theme]
scheme = "auto"
accent = "#6A7038"
accent_dark = "#A0A77B"
```

```toml [content/guides.toml]
preset = "docs"
title = "Guides"

[order]
"." = ["authoring", "structure"]
```

```json [package.json] vars
{
  "name": "@example/docs",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "prophecy dev",
    "build": "prophecy build",
    "preview": "prophecy preview",
    "check": "prophecy check --strict"
  },
  "devDependencies": {
    "@ekesti/prophecy": "^{{version}}"
  }
}
```

::

::

::chapter
+++
title = "Clean, predictable project layout"
lead = "Markdown lives directly under content/. Non-routable files use an underscore prefix."
columns = 2
+++

::file-tree
+++
title = "my-docs"
highlight = ["prophecy.toml", "content/guides.toml", "content/_theme.css"]
entries = [
{ name = "package.json", comment = "Only @ekesti/prophecy needed" },
{ name = "prophecy.toml", comment = "Site spec, nav, theme, SEO, footer" },
{
name = "content/",
children = [
{ name = "index.md", comment = "Landing or docs home page" },
{ name = "guides.toml", comment = "Docs collection options & order" },
{ name = "guides/", children = ["index.md", "authoring.md", "structure.md"] },
{ name = "_partials/", comment = "Reusable ::include fragments" },
{ name = "_data/", comment = "Typed TOML data tables" },
{ name = "_theme.css", comment = "Auto-loaded @layer prophecy.user" },
],
},
{ name = "static/", comment = "Root-served icons, logos, and media" },
]
+++
::

::callout
+++
type = "tip"
title = "Zero generated boilerplate to maintain"
+++
Prophecy generates its SvelteKit shell inside `.prophecy/` on demand. Keep `.prophecy/` and `.svelte-kit/` in `.gitignore` — commit only your TOML spec, Markdown, and media.
::

::

::chapter
+++
title = "Explore the documentation"
lead = "Read the guides or jump straight to the spec, component, and Lineform references."
+++

:::cards{cols=3}
::card{title="Getting Started" href="/guides" badge="Start" description="Scaffold a zero-TS site, run the CLI, and deploy static or SSR."}
::
::card{title="Authoring & Comark" href="/guides/authoring" description="TOML frontmatter, block props, code annotations, includes, vars, and images."}
::
::card{title="Structure & i18n" href="/guides/structure" description="Collections, layouts, sidebar groups, _ folders, and BCP 47 i18n."}
::
::card{title="Theming & Brands" href="/guides/theming" description="Theme tokens, zero-TS brand packages, and the 8-layer CSS cascade."}
::
::card{title="Plugins & Layout Slots" href="/guides/plugins" description="Split client/server plugins, custom MDC components, and 11 layout slots."}
::
::card{title="Search, SEO & AI" href="/guides/seo-and-ai" description="Inverted search, JSON-LD, sitemaps, llms.txt, and Markdown negotiation."}
::
::card{title="Configuration & CLI" href="/reference" badge="Reference" description="Complete reference for prophecy.toml, collections, frontmatter, and CLI flags."}
::
::card{title="Built-in Components" href="/reference/components" badge="13+ Built-ins" description="Live examples and prop tables for every bundled MDC component."}
::
::card{title="Lineform Diagrams" href="/reference/lineform" badge="Interactive" description="14 interactive schematics and a complete Lineform DSL quick reference."}
::
:::

::
