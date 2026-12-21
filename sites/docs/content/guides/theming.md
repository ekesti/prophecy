+++
cover = "/vault.webp"
title = "Theming, Brand Layers & CSS Cascade"
nav_title = "Theming & Brands"
description = "Customize color schemes, accents, typography, zero-TS brand layers, the 8-layer CSS cascade, and Prophecy's --p-* and --bp-* design tokens."
badge = "Design"
+++

# Theming, Brand Layers & CSS Cascade

Prophecy ships with a neutral archival sheet aesthetic — warm light paper, deep starfield dark mode, subtle paper grain, and dual-theme syntax highlighting — designed to be branded without fighting specificity. Every built-in stylesheet is organized into an explicit **8-layer CSS cascade** so plugins, reusable brand packages, and site overrides stack in deterministic order.

## Configuring `[theme]` in `prophecy.toml`

Most sites can establish a distinct visual identity directly inside `prophecy.toml` without writing any CSS:

```toml [prophecy.toml]
[theme]
scheme = "auto" # "auto" | "light" | "dark"
accent = "#6A7038" # Light-mode accent (Cosmofi Unripe)
accent_dark = "#A0A77B" # Optional dark-mode accent override
grain = true # Toggle tactile paper grain texture
css = "content/_theme.css" # Optional custom stylesheet path

[theme.fonts]
display = "'Instrument Sans', system-ui, sans-serif"
sans = "'Inter Variable', system-ui, sans-serif"
mono = "'JetBrains Mono', ui-monospace, monospace"
```

- **`scheme`** — `"auto"` (default) follows the system preference and displays the header theme toggle; `"light"` or `"dark"` locks the site to one scheme and hides the toggle.
- **`accent` / `accent_dark`** — sets `--p-user-accent` and `--p-user-accent-dark`. If you set `accent` without `accent_dark`, Prophecy automatically derives a readable dark-mode accent via `color-mix(in oklab, var(--p-user-accent) 74%, var(--p-paper))`.
- **`grain`** — set `grain = false` to render clean flat surfaces with zero grain tiles (`data-grain="off"`).
- **`fonts`** — sanitized font-family stacks injected safely into `:root` (`--p-user-font-display`, `--p-user-font-sans`, `--p-user-font-mono`). Unsafe values containing `url(...)`, semicolons, or markup characters are rejected automatically.

## Zero-TS brand layers vs `_theme.css`

When maintaining multiple documentation sites under one visual identity, package your palette, favicon, logo, font stacks, default footer note, and `@layer prophecy.brand` stylesheet into a **Brand Layer** (`defineBrand`) and reference it straight from `prophecy.toml`:

:::tabs{group="brand-mode" label="Brand configuration forms"}
::tab{label="Package preset" value="preset" badge="Zero-TS"}
Point `[theme].brand` at any installed package exporting a `ProphecyBrandLayer`:

```toml [prophecy.toml]
[theme]
brand = "@ekesti/brand/prophecy"
```

::

::tab{label="Parameterized factory" value="factory"}
Pass options directly to a brand package's `createBrand` factory from TOML using `[theme.brand]` with `from`:

```toml [prophecy.toml]
[theme.brand]
from = "@ekesti/brand/prophecy"
accent = "forest"
footer_note = "© 2026 Ekesti Labs"
```

::

::tab{label="Local _theme.css" value="local"}
For single-site tweaks, drop a `content/_theme.css` (or `src/theme.css`) file in your site. Prophecy auto-loads it into `@layer prophecy.user` — the highest-priority layer:

```css [content/_theme.css]
@layer prophecy.user {
  :root {
    --p-frame-docs: 56rem;
    --p-radius-md: 10px;
  }
}
```

::
:::

Brand defaults (`site.icon`, `site.logo`, `theme.accent`, `theme.accent_dark`, `theme.fonts`, `footer.note`) only fill in fields your site did not explicitly configure in `prophecy.toml`. If you set `theme.accent` manually without `theme.accent_dark`, Prophecy intentionally skips inheriting the brand's `accentDark` so your chosen accent drives both light and dark modes.

## The 8-layer CSS cascade

Prophecy declares a single canonical `@layer` order at the top of `tokens.css` so every rule resolves predictably from lowest to highest precedence — never requiring `!important`:

```css
@layer prophecy.ui, prophecy.tokens, prophecy.base, prophecy.prose, prophecy.components, prophecy.plugins, prophecy.brand, prophecy.user;
```

```blueprint
title "Prophecy 8-Layer CSS Cascade (Lowest -> Highest Precedence)"

col gap=1.4 align=center {
  group core "Core Framework Layers" badge="BUILT-IN" {
    row gap=1.2 align=center {
      ui: box "1. prophecy.ui" color=black detail="Low-level UI chrome primitives (topbar, dropdown, focus trap)"
      tokens: box "2. prophecy.tokens" color=blue detail="Root --p-* semantic surface, ink, accent, syntax & motion tokens"
      base: box "3. prophecy.base" color=cyan detail="Shell transitions, active markers, selection, and print resets"
      prose: box "4. prophecy.prose" color=green detail="Typography rhythm, headings, tables, lists, and code blocks"
      comp: box "5. prophecy.components" color=yellow detail="Built-in MDC component styles and brand mark sizing"
      ui -> tokens
      tokens -> base
      base -> prose
      prose -> comp
    }
  }
  group ext "Extension & Override Layers" badge="CUSTOMIZABLE" {
    row gap=1.8 align=center {
      plugins: box "6. prophecy.plugins" color=magenta detail="Plugin stylesheets registered via plugin.styles"
      brand: box "7. prophecy.brand" color=accent detail="Shared organization brand package via [theme].brand"
      user: box "8. prophecy.user" accent fill=hatch detail="Site overrides in content/_theme.css, src/theme.css, or [theme].css"
      plugins -> brand
      brand -> user
    }
  }
}

core.comp -> ext.plugins "cascades into"
```

> [!TIP]
> Always wrap custom overrides in `@layer prophecy.user { ... }` (or `@layer prophecy.brand` / `@layer prophecy.plugins` when authoring packages) so cascade ordering stays clean even when components use `:global(...)` selectors.

## `--p-*` Design token reference

All Prophecy color tokens use modern CSS `light-dark()` so light mode, dark mode, and the always-dark footer sheet adapt automatically without duplicated selectors.

### Surfaces, ink, and borders

| Token               | Light default      | Dark default     | Role                                                 |
| ------------------- | ------------------ | ---------------- | ---------------------------------------------------- |
| `--p-bg`            | `#fcfcfa`          | `#1b1b19`        | Primary document sheet background                    |
| `--p-field`         | `oklch(95% 0 0)`   | `oklch(16% 0 0)` | Outer hatched canvas surrounding the sheet           |
| `--p-field-hatch`   | `oklch(88.5% 0 0)` | `oklch(22% 0 0)` | Diagonal field hatch lines                           |
| `--p-surface`       | `#f3f2ef`          | `#21201f`        | Callouts, cards, inputs, and subtle containers       |
| `--p-surface-2`     | `#ededea`          | `#282826`        | Elevated tab bars and code headers                   |
| `--p-raised`        | `#fefefd`          | `#252423`        | Floating buttons and raised interactive controls     |
| `--p-code-bg`       | `#f3f2ef`          | `#191919`        | Fenced code block and file-tree background           |
| `--p-fg`            | `#2f2e2a`          | `#dedcd2`        | Headings and primary UI ink                          |
| `--p-body`          | `#45433d`          | `#c9c7bb`        | Long-form body prose                                 |
| `--p-fg-muted`      | `#5e5d58`          | `#a3a29b`        | Secondary labels, descriptions, and metadata         |
| `--p-fg-subtle`     | `#6c6b66`          | `#908f88`        | Captions, kickers, and tertiary UI hints             |
| `--p-border`        | `#e3e2de`          | `#2c2c2a`        | Hairline dividers and card borders                   |
| `--p-border-strong` | `#d2d1cc`          | `#3a3936`        | Controls, keycaps, menus, and interactive hover edge |
| `--p-rail`          | `#dad9d5`          | `#2c2c2a`        | Vertical sheet rails and floating pane borders       |

### Accent, semantic tones, and syntax

| Token                         | Role                                                                                                                                   |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `--p-accent`                  | Active light/dark accent (`light-dark(var(--p-print), var(--p-signal))`)                                                               |
| `--p-accent-text`             | High-contrast accent tint used for inline links and active pills                                                                       |
| `--p-accent-fg`               | Contrasting foreground ink placed on solid accent fills                                                                                |
| `--p-accent-soft`             | `12%` accent tint for badges, pills, and active surfaces                                                                               |
| `--p-tone-note` / `info`      | Informational callout and badge tone                                                                                                   |
| `--p-tone-tip`                | Success / tip callout and copied confirmation tone                                                                                     |
| `--p-tone-important`          | Highlighted / important callout tone                                                                                                   |
| `--p-tone-warning`            | Warning and deprecation badge tone                                                                                                     |
| `--p-tone-caution` / `danger` | Error, caution, and destructive diagnostic tone                                                                                        |
| `--p-syn-*`                   | Cosmofi build-time syntax tokens (`keyword`, `function`, `string`, `constant`, `type`, `number`, `variable`, `comment`, `punctuation`) |

### Typography, layout, radius, and motion

| Token                                                        | Default                                 | Role                                                   |
| ------------------------------------------------------------ | --------------------------------------- | ------------------------------------------------------ |
| `--p-font-display`, `--p-font-sans`, `--p-font-mono`         | Inter Variable / system-ui / monospace  | Font stacks (overridden by `[theme.fonts]`)            |
| `--p-text-xs`, `--p-text-sm`, `--p-text-base`, `--p-text-lg` | `0.75rem` .. `1.125rem`                 | Modular type scale                                     |
| `--p-frame-landing`, `--p-frame-docs`, `--p-prose-max`       | `76rem` / `52rem` / `48rem`             | Sheet frame and reading-measure widths                 |
| `--p-radius-xs` .. `--p-radius-lg`                           | `6px`, `8px`, `12px`, `16px`            | Consistent corner radii                                |
| `--p-dur`, `--p-dur-slow`, `--p-ease`                        | `180ms` / `280ms` / `cubic-bezier(...)` | Transitions (automatically `0ms` under reduced motion) |

### Blueprint CSS bridge (`--bp-*`)

Prophecy automatically bridges its theme tokens into every rendered Blueprint schematic so diagrams match your light/dark surfaces, typography, border contrast, and brand accent out of the box:

- `--bp-ink` ← `--p-fg`, `--bp-paper` ← `--p-bg`, `--bp-accent` ← `--p-accent`
- `--bp-border` ← `--p-border-strong`, `--bp-muted` ← `--p-fg-muted`, `--bp-danger` ← `--p-tone-danger`
- `--bp-font` ← `--p-font-sans`, `--bp-mono` ← `--p-font-mono`, `--bp-radius` ← `--p-radius-sm`

When a diagram explicitly selects a non-default ANSI theme such as `theme=catppuccin` or `theme=nord`, Prophecy resets `--bp-accent: initial` on that SVG so the chosen palette's own accent shines through cleanly.

## Light/dark contrast & WCAG AA guidance

When choosing custom `[theme].accent` and `[theme].accent_dark` pairs:

- Aim for **>= 4.5:1** contrast against `--p-bg` (`#fcfcfa` in light mode, `#1b1b19` in dark mode) for text links and active ToC indicators.
- Light-mode accents work best with mid-to-deep luminance (like Cosmofi Unripe `#6A7038` or vermilion `#B03514`), whereas dark-mode accents need lifted luminance and gentler chroma (like `#A0A77B`).
- Test both light and dark modes (plus browser print preview — Prophecy ships a clean `@media print` stylesheet that hides navigation chrome and restores black-on-white print contrast).

Next, extend Prophecy with custom components, server data loaders, and layout slots in [Plugins & Layout Slots](./plugins.md).
