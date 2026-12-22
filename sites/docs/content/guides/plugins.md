+++
cover = "/vault.webp"
title = "Plugins & Layout Slots"
nav_title = "Plugins & Slots"
description = "Split client/server plugins, custom MDC components, page data loaders, and all 11 layout slots."
badge = "Extend"
+++

# Plugins & Layout Slots

Keep simple sites zero-code, and add typed escape hatches when you need custom widgets, build-time datasets, Markdown transforms, or shell chrome. Register plugins in `prophecy.toml` or `prophecy.config.ts`.

## Strict browser/server plugin split

A Prophecy plugin (`plugin`) can bundle browser-side Svelte components, layout slots, and CSS alongside Node/Bun server-only `loadPageData` loaders and `comarkPlugins`. To guarantee server code (`node:fs`, database clients, build scripts) **never leaks into the browser bundle**, Prophecy compiles plugins into two separate virtual modules:

- **`virtual:prophecy/plugins/client`** — imports **only** each plugin's `client` entrypoint (or `<pkg>/client` subpath export), collecting `components`, `slots`, and `styles` (`@layer prophecy.plugins`).
- **`virtual:prophecy/plugins/server`** — imports **only** each plugin's `server` entrypoint (or `<pkg>/server` subpath export), collecting `comarkPlugins` and `loadPageData` hooks.

::code-group

```ts [my-plugin/index.ts]
import { plugin } from '@ekesti/prophecy'

import clientPlugin from './client'
import serverPlugin from './server'

export default plugin({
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
import { plugin } from '@ekesti/prophecy'

import MetricCard from './metric-card.svelte'
import StatusBadge from './status-badge.svelte'

export default plugin({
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

import { plugin } from '@ekesti/prophecy'

export default plugin({
  name: '@acme/prophecy-metrics',
  dataKey: 'metrics',
  async loadPageData({ root, entry }) {
    const raw = await readFile(join(root, 'data/metrics.json'), 'utf8')
    return { slug: entry?.slug, items: JSON.parse(raw) }
  },
})
```

::

Inside any plugin Svelte component, read server-loaded page data from Svelte context using the exported `PAGE_DATA` symbol (`import { PAGE_DATA } from '@ekesti/prophecy/runtime'`, `getContext(PAGE_DATA)`), keyed by your plugin's `dataKey`.

## Registering plugins & `prophecy.config.ts`

Zero-TS sites can enable installed plugins directly in `prophecy.toml`:

```toml [prophecy.toml]
plugins = ["@ppcp/benchmark"]
```

When you need inline plugins, extra Comark plugins, a custom SvelteKit adapter, or Vite configuration hooks, add an optional `prophecy.config.ts` at your site root using `config`:

```ts [prophecy.config.ts]
import { config } from '@ekesti/prophecy'

import myPlugin from './plugins/my-plugin'

export default config({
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

```lineform
@title "Prophecy Page Shell — All 11 Named Layout Slots"

@style nav_slot { color=cyan }
@style sidebar_slot { color=green }
@style content_slot { accent }
@style aside_slot { color=magenta }
@style footer_slot { color=blue }

col gap=1.2 align=stretch {
  top: group "Top Chrome (SiteShell + NavRail)" badge="SHELL" {
    col gap=0.9 align=stretch {
      banner: box "banner" color=yellow detail="Replaces [banner] bar above the sticky header"
      row gap=1.2 align=center {
        nav_start: box "navStart" use=nav_slot detail="Inside header brand group, right after logo & title"
        nav_mid: box "Primary Nav + Search" fill=dots detail="Built-in nav links, search trigger, versions, theme & repo"
        nav_end: box "navEnd" use=nav_slot detail="End of header actions bar, after repo link"
      }
    }
  }

  row gap=1.4 align=stretch {
    left: group "DocsSidebar" badge="LEFT PANE" {
      col gap=0.9 align=stretch {
        sb_top: box "sidebarTop" use=sidebar_slot detail="Above root & collection navigation trees"
        sb_tree: box "Sidebar Tree" fill=dots detail="Collections, dividers, and collapsible folder groups"
        sb_bot: box "sidebarBottom" use=sidebar_slot detail="Pinned below sidebar navigation trees"
      }
    }

    main: group "Main Article Sheet" badge="CONTENT" {
      col gap=0.9 align=stretch {
        doc_pre: box "docBefore" use=content_slot detail="Above page prose (supported in docs, landing, and page layouts)"
        prose: box "Comark Prose Body" fill=hatch detail="Rendered MarkdownDocument + MDC components"
        doc_post: box "docAfter" use=content_slot detail="Below page prose, before edit link & pagination"
      }
    }

    right: group "DocsToc Rail" badge="RIGHT PANE" {
      col gap=0.9 align=stretch {
        as_top: box "asideTop" use=aside_slot detail="Top of desktop ToC rail above heading links"
        toc_list: box "On This Page" fill=dots detail="Scroll-spy ToC links + scroll progress bar"
        as_bot: box "asideBottom" use=aside_slot detail="Bottom of desktop ToC rail (e.g. feedback or CTA widget)"
      }
    }
  }

  foot: group "Footer Chrome (SiteShell)" badge="FOOTER" {
    col gap=0.9 align=stretch {
      ft_pre: box "footerBefore" use=footer_slot detail="Full sheet width immediately above SiteFooter"
      ft_main: box "SiteFooter" fill=solid detail="Torn-edge dark sheet with description, link groups, note & tools"
      ft_post: box "footerAfter" use=footer_slot detail="Full sheet width immediately below SiteFooter"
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
