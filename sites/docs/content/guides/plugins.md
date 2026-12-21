+++
cover = "/vault.webp"
title = "Plugins & Layout Slots"
nav_title = "Plugins & Slots"
description = "Extend Prophecy with split client/server plugins, custom Comark MDC components, loadPageData hooks, prophecy.config.ts, and all 11 named layout slots."
badge = "Extend"
+++

# Plugins & Layout Slots

Prophecy keeps zero-code sites simple while giving teams clean, typed escape hatches when a documentation site needs interactive widgets, build-time datasets, custom Markdown transforms, or injected shell chrome. You can register plugins declaratively in `prophecy.toml` or programmatically in `prophecy.config.ts`.

## Strict browser/server plugin split

A Prophecy plugin (`definePlugin`) can bundle browser-side Svelte components, layout slots, and CSS alongside Node/Bun server-only `loadPageData` loaders and `comarkPlugins`. To guarantee server code (`node:fs`, database clients, build scripts) **never leaks into the browser bundle**, Prophecy compiles plugins into two separate virtual modules:

- **`virtual:prophecy/plugins/client`** — imports **only** each plugin's `client` entrypoint (or `<pkg>/client` subpath export), collecting `components`, `slots`, and `styles` (`@layer prophecy.plugins`).
- **`virtual:prophecy/plugins/server`** — imports **only** each plugin's `server` entrypoint (or `<pkg>/server` subpath export), collecting `comarkPlugins` and `loadPageData` hooks.

::code-group

```ts [my-plugin/index.ts]
import { definePlugin } from '@ekesti/prophecy'

import clientPlugin from './client'
import serverPlugin from './server'

export default definePlugin({
  name: '@acme/prophecy-metrics',
  client: '@acme/prophecy-metrics/client',
  server: '@acme/prophecy-metrics/server',
  dataKey: 'metrics',
  components: clientPlugin.components,
  slots: clientPlugin.slots,
  styles: ['./styles.css'],
  loadPageData: serverPlugin.loadPageData,
})
```

```ts [my-plugin/client.ts]
import { definePlugin } from '@ekesti/prophecy'

import MetricCard from './metric-card.svelte'
import StatusBadge from './status-badge.svelte'

export default definePlugin({
  name: '@acme/prophecy-metrics',
  dataKey: 'metrics',
  components: { MetricCard },
  slots: { asideBottom: StatusBadge },
  styles: ['./styles.css'],
})
```

```ts [my-plugin/server.ts]
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { definePlugin } from '@ekesti/prophecy'

export default definePlugin({
  name: '@acme/prophecy-metrics',
  dataKey: 'metrics',
  async loadPageData({ root, entry }) {
    const raw = await readFile(join(root, 'data/metrics.json'), 'utf8')
    return { slug: entry?.slug, items: JSON.parse(raw) }
  },
})
```

::

Inside any plugin Svelte component, read server-loaded page data from Svelte context using the exported `PROPHECY_PAGE_DATA_KEY` symbol (`getContext(PROPHECY_PAGE_DATA_KEY)`), keyed by your plugin's `dataKey`.

## Registering plugins & `prophecy.config.ts`

Zero-TS sites can enable installed plugins directly in `prophecy.toml`:

```toml [prophecy.toml]
plugins = ["@ekesti/prophecy-benchmark"]
```

When you need inline plugins, extra Comark plugins, a custom SvelteKit adapter, or Vite configuration hooks, add an optional `prophecy.config.ts` at your site root using `defineConfig`:

```ts [prophecy.config.ts]
import { defineConfig } from '@ekesti/prophecy'

import myPlugin from './plugins/my-plugin'

export default defineConfig({
  drafts: process.env.PREVIEW === '1',
  plugins: [myPlugin],
  markdown: {
    comarkPlugins: [],
  },
  vite: {
    define: {
      __BUILD_SHA__: JSON.stringify(process.env.GITHUB_SHA ?? 'dev'),
    },
  },
})
```

::callout
+++
type = "tip"
title = "Site-local components and slots without a full plugin"
+++
For single-site customizations, export `components` from `src/components.ts` (merged over `docsComponents` via `virtual:prophecy/components`) and export `slots` from `src/slots.ts` (loaded via `virtual:prophecy/slots`). Keeping UI slots in `src/slots.ts` instead of `prophecy.config.ts` keeps server config cleanly separated from browser Svelte components.
::

## All 11 named layout slots

Prophecy exposes **11 named layout slots** across `SiteShell`, `NavRail`, `DocsSidebar`, `DocsLayout`, `LandingLayout`, `PageLayout`, and `DocsToc`. Any brand layer, plugin, or `src/slots.ts` file can inject Svelte components into these slots without overriding routes:

```blueprint
title "Prophecy Page Shell — All 11 Named Layout Slots"

col gap=1.2 align=stretch {
  group top "Top Chrome (SiteShell + NavRail)" badge="SHELL" {
    col gap=0.9 align=stretch {
      banner: box "banner" color=yellow detail="Replaces [banner] bar above the sticky header"
      row gap=1.2 align=center {
        nav_start: box "navStart" color=cyan detail="Inside header brand group, right after logo & title"
        nav_mid: box "Primary Nav + Search" fill=dots detail="Built-in nav links, search trigger, versions, theme & repo"
        nav_end: box "navEnd" color=cyan detail="End of header actions bar, after repo link"
      }
    }
  }

  row gap=1.4 align=stretch {
    group left "DocsSidebar" badge="LEFT PANE" {
      col gap=0.9 align=stretch {
        sb_top: box "sidebarTop" color=green detail="Above root & collection navigation trees"
        sb_tree: box "Sidebar Tree" fill=dots detail="Collections, dividers, and collapsible folder groups"
        sb_bot: box "sidebarBottom" color=green detail="Pinned below sidebar navigation trees"
      }
    }

    group main "Main Article Sheet" badge="CONTENT" {
      col gap=0.9 align=stretch {
        doc_pre: box "docBefore" accent detail="Above page prose (supported in docs, landing, and page layouts)"
        prose: box "Comark Prose Body" fill=hatch detail="Rendered MarkdownDocument + MDC components"
        doc_post: box "docAfter" accent detail="Below page prose, before edit link & pagination"
      }
    }

    group right "DocsToc Rail" badge="RIGHT PANE" {
      col gap=0.9 align=stretch {
        as_top: box "asideTop" color=magenta detail="Top of desktop ToC rail above heading links"
        toc_list: box "On This Page" fill=dots detail="Scroll-spy ToC links + scroll progress bar"
        as_bot: box "asideBottom" color=magenta detail="Bottom of desktop ToC rail (e.g. feedback or CTA widget)"
      }
    }
  }

  group foot "Footer Chrome (SiteShell)" badge="FOOTER" {
    col gap=0.9 align=stretch {
      ft_pre: box "footerBefore" color=blue detail="Full sheet width immediately above SiteFooter"
      ft_main: box "SiteFooter" fill=solid detail="Torn-edge dark sheet with description, link groups, note & tools"
      ft_post: box "footerAfter" color=blue detail="Full sheet width immediately below SiteFooter"
    }
  }
}
```

### Slot reference & precedence

| Slot            | Rendered inside         | Layouts                         | Common use cases                                    |
| --------------- | ----------------------- | ------------------------------- | --------------------------------------------------- |
| `banner`        | `SiteShell`             | All (`docs`, `landing`, `page`) | Custom release/status bar replacing `[banner]`      |
| `navStart`      | `NavRail`               | All                             | Environment badge or product switcher beside logo   |
| `navEnd`        | `NavRail`               | All                             | Login link, CTA button, or custom header action     |
| `sidebarTop`    | `DocsSidebar`           | `docs`                          | Quick filter, SDK selector, or workspace indicator  |
| `sidebarBottom` | `DocsSidebar`           | `docs`                          | Support links or pinned sidebar card                |
| `docBefore`     | `Docs`/`Landing`/`Page` | All                             | Deprecation banner, reading time, or audio summary  |
| `docAfter`      | `Docs`/`Landing`/`Page` | All                             | "Was this helpful?" feedback widget or related docs |
| `asideTop`      | `DocsToc` (rail)        | `docs` (desktop rail)           | Sponsor badge or version notice above ToC           |
| `asideBottom`   | `DocsToc` (rail)        | `docs` (desktop rail)           | Community CTA, Discord card, or benchmark legend    |
| `footerBefore`  | `SiteShell`             | All                             | Newsletter signup or pre-footer call to action      |
| `footerAfter`   | `SiteShell`             | All                             | Legal disclosure strip or status widget             |

When multiple sources register the same slot name, Prophecy merges them in deterministic order: **Brand layer → Plugins (in declaration order) → Site `src/slots.ts` / `prophecy.config.ts`**, so site-level slots always take precedence.

### Example `src/slots.ts`

```ts [src/slots.ts]
import type { ProphecySlots } from '@ekesti/prophecy'

import FeedbackWidget from './components/feedback-widget.svelte'
import ReleasePill from './components/release-pill.svelte'

export const slots: ProphecySlots = {
  navStart: ReleasePill,
  docAfter: FeedbackWidget,
}
```

### Custom Comark plugins and `prophecy check`

Any `comarkPlugins` exported by a server plugin or configured in `prophecy.config.ts` under `markdown.comarkPlugins` run identically during **both** SvelteKit page rendering and `prophecy check`. Likewise, `prophecy check` automatically discovers every component key declared by your plugins and `src/components.ts` so custom MDC tags pass strict tag validation without false positives.

Next, explore Prophecy's built-in search engine, structured SEO output, and AI-native Markdown endpoints in [Search, SEO & AI Endpoints](./seo-and-ai.md).
