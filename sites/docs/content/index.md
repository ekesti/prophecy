+++
layout = "landing"
title = "Prophecy"
description = "Zero-code Comark documentation and static site framework powered by TOML, SvelteKit, and Bun."
+++

::hero
+++
title = "Documentation,\nwithout the plumbing."
lead = "Turn a prophecy.toml spec and a folder of Comark Markdown into a static documentation portal — complete with build-time Limn highlighting, live Blueprint schematics, typo-tolerant search, and AI-native Markdown endpoints."
install = "bun add -d @ekesti/prophecy"
actions = [
{ label = "Get Started", to = "/guides" },
{ label = "Browse Reference", to = "/reference" },
]
+++

```blueprint
title "Prophecy Stack"
projection iso

stack dz=3.2 {
  author: plate "TOML + Comark" size=[8, 6] fill=solid detail="prophecy.toml, collections, and Comark Markdown"
  engine: plate "Compiler + Shell" size=[8, 6] accent detail="Limn highlighting, Blueprint SVG, search index & SvelteKit shell"
  output: plate "HTML + AI Twins" size=[8, 6] fill=hatch detail="Static HTML, per-page .md mirrors, llms.txt & sitemap.xml"
}

author -> engine at=[2.2, 3.0] style=signal
engine -> output at=[5.8, 3.0] style=signal
```

::

::chapter
+++
title = "One pipeline from source to browser and agent"
lead = "Author structured TOML and Comark once. Prophecy compiles, validates, and emits both human-readable static pages and machine-readable Markdown endpoints in a single pass."
+++

```blueprint
title "Prophecy Architecture"
variant draft

row gap=2 align=center {
  group inputs "Authoring Inputs" badge="DATA" {
    col gap=1 align=stretch {
      spec: box "prophecy.toml" color=blue detail="Site metadata, nav, theme, vars, SEO, and footer spec"
      docs: box "content/*.md" color=cyan detail="Comark Markdown with TOML frontmatter and block props"
      ext: box "Plugins & Brands" color=magenta detail="Optional split client/server plugins and brand layers"
    }
  }
  group compiler "Build Pipeline" badge="v0.2" {
    auto dir=tb gap=1 {
      parse: box "Comark + Limn" accent detail="TOML props, link rewriting, code highlighting, and partials"
      bp: box "Blueprint + Mermaid" color=yellow detail="Build-time SSR SVG compilation and caret diagnostics"
      idx: box "Search Index" color=green detail="Per-locale inverted index with CJK n-grams and code symbols"
      parse -> bp
      bp -> idx
    }
  }
  group outputs "Generated Artifacts" badge="STATIC" {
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
compiler.bp -> outputs.html "prerender"
compiler.idx -> outputs.html "chunk"
compiler.parse -> outputs.md "mirror"
compiler.parse -> outputs.disco "index"

step "1. Author" focus=[inputs.spec, inputs.docs, inputs.ext] wires=[inputs.spec->compiler.parse, inputs.docs->compiler.parse, inputs.ext->compiler.parse] caption="Start with prophecy.toml and Markdown — zero src/, vite.config.ts, or tsconfig.json required"
step "2. Compile & Check" focus=[compiler.parse, compiler.bp, compiler.idx] wires=[compiler.parse->compiler.bp, compiler.bp->compiler.idx] caption="Comark parses TOML props, Limn tokenizes code, Blueprint compiles interactive SVG, and search builds an inverted index"
step "3. Emit Static & AI" focus=[outputs.html, outputs.md, outputs.disco] wires=[compiler.bp->outputs.html, compiler.idx->outputs.html, compiler.parse->outputs.md, compiler.parse->outputs.disco] caption="Output serves fast prerendered HTML to browsers and clean Markdown endpoints to AI agents"
```

::

::chapter
+++
title = "Engineered for editorial clarity"
lead = "Every subsystem is neutral by default, statically validated before build, and customizable without ejecting from the framework."
+++

::directory
+++
cols = 3
items = [
{ title = "Zero-TS Data-First Workflow", tag = "SPEC v1", icon = "rocket", to = "/guides", text = "Ship a full documentation portal from prophecy.toml and Markdown alone. Progressive flat content/ starts single-locale and scales to BCP 47 i18n on demand." },
{ title = "Comark MDC + TOML Props", tag = "COMARK", icon = "code", to = "/guides/authoring", text = "Pass typed arrays, booleans, and nested tables via +++ blocks. Includes Limn build-time highlighting, line directives, snippets, variables, and 13+ built-ins." },
{ title = "Interactive Blueprint Schematics", tag = "SVG", icon = "blocks", to = "/reference/blueprint", text = "Author live, SSR-complete architecture, sequence, state, packet, and isometric stack diagrams in fenced blueprint blocks with pan/zoom and walkthroughs." },
{ title = "Frontier SEO & AI Endpoints", tag = "AI-NATIVE", icon = "bot", to = "/guides/seo-and-ai", text = "Automatic sitemap.xml, robots.txt, JSON-LD graphs, llms.txt, llms-full.txt, per-page .md mirrors, and Accept: text/markdown negotiation." },
{ title = "8-Layer CSS Cascade & Brands", tag = "LAYERS", icon = "palette", to = "/guides/theming", text = "Deterministic CSS @layer ordering lets brand presets and content/_theme.css override tokens cleanly with zero !important battles." },
{ title = "Split Plugins & 11 Layout Slots", tag = "EXTEND", icon = "puzzle", to = "/guides/plugins", text = "Register browser-safe client components, server page-data loaders, Comark plugins, and 11 named layout slots with strict client/server isolation." },
]
+++
::

::

::chapter
+++
title = "Quickstart in three files"
lead = "Scaffold a site with prophecy init or wire three minimal files by hand — Bun >= 1.4.2 and @ekesti/prophecy are the only requirements."
columns = 2
+++

:::steps
::step{title="Install and scaffold"}
Create a directory, install `@ekesti/prophecy`, and scaffold `prophecy.toml`, `content/index.md`, and `package.json`:

```bash
mkdir my-docs && cd my-docs
bun add -d @ekesti/prophecy
bun run prophecy init --title "My Docs"
```

::

::step{title="Validate strictly"}
Run `prophecy check --strict` to verify your TOML schemas, navigation order, internal links, `#anchors`, assets, MDC tags, Mermaid graphs, and Blueprint schematics before building:

```bash
bun run prophecy check --strict
```

::

::step{title="Develop and ship"}
Start the local dev server with granular Markdown HMR, or build production static HTML into `build/`:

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
lead = "Single-locale sites place Markdown directly under content/. Non-routable infrastructure uses a universal underscore prefix."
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
Prophecy synthesizes its SvelteKit shell inside `.prophecy/` on demand during `dev`, `build`, and `sync`. Keep `.prophecy/` and `.svelte-kit/` out of Git — your repository only tracks your TOML spec, Markdown content, static media, and any optional overrides.
::

::

::chapter
+++
title = "Explore the documentation"
lead = "Start with the step-by-step guides or jump directly into the exhaustive configuration, component, and Blueprint references."
+++

:::cards{cols=3}
::card{title="Getting Started" href="/guides" badge="Start" description="Scaffold a zero-TS site, run dev/check/build/preview, and deploy with static or SSR adapters."}
::
::card{title="Authoring & Comark" href="/guides/authoring" description="TOML frontmatter, block props, code annotations, includes, [vars], ProseImg, and Blueprint blocks."}
::
::card{title="Structure & i18n" href="/guides/structure" description="Collections, 3 page layouts, sidebar dividers, _ infrastructure, BCP 47 fallback chains, and versions."}
::
::card{title="Theming & Brands" href="/guides/theming" description="Theme options, zero-TS brand layers, the 8-layer CSS cascade, and the full --p-* token system."}
::
::card{title="Plugins & Layout Slots" href="/guides/plugins" description="Split client/server plugins, custom MDC components, loadPageData hooks, and all 11 layout slots."}
::
::card{title="Search, SEO & AI" href="/guides/seo-and-ai" description="Typo-tolerant inverted search, JSON-LD, sitemap.xml, llms.txt, and Accept: text/markdown."}
::
::card{title="Configuration & CLI" href="/reference" badge="Reference" description="Exhaustive param-field spec for prophecy.toml, collections, frontmatter, schemas, and CLI flags."}
::
::card{title="Built-in Components" href="/reference/components" badge="13+ Built-ins" description="Live interactive showcase and prop tables for every bundled Comark MDC component and prose override."}
::
::card{title="Blueprint Diagrams" href="/reference/blueprint" badge="Interactive" description="14 live schematics plus a complete Blueprint DSL quick reference for layouts, themes, and walkthroughs."}
::
:::

::
