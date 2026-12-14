<!--
  @component
  Responsive 3-column Ekesti-derived documentation shell for Prophecy Docs.
  Imports fonts and design tokens ONLY here so non-docs sites pay zero bytes.
-->
<script lang="ts">
  import '@fontsource-variable/archivo/standard.css'
  import '@fontsource/ibm-plex-mono/400.css'
  import '@fontsource/ibm-plex-mono/500.css'
  import '#src/docs/styles/tokens.css'
  import '#src/docs/styles/prose.css'
  import ExternalLink from '@lucide/svelte/icons/external-link'
  import Pencil from '@lucide/svelte/icons/pencil'
  import type { Snippet } from 'svelte'

  import type { TocItem } from '#src/docs/markdown.ts'
  import type { DocsPageMeta } from '#src/docs/nav.ts'
  import type { SearchRecord } from '#src/docs/search-client.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { Icon } from '#src/spec/schema.ts'

  import DocsBreadcrumbs from './docs-breadcrumbs.svelte'
  import DocsHeader from './docs-header.svelte'
  import DocsPagination from './docs-pagination.svelte'
  import DocsSearch from './docs-search.svelte'
  import DocsSidebar from './docs-sidebar.svelte'
  import DocsToc from './docs-toc.svelte'
  import { buildThemeInitHead } from './helpers.ts'
  import type {
    DocsLocaleLink,
    DocsRepoConfig,
    DocsThemeConfig,
  } from './helpers.ts'

  interface Props {
    readonly siteTitle: string
    readonly siteLogo?: Icon
    readonly homeHref?: string
    readonly locale: string
    readonly slug: string
    readonly title?: string
    readonly description?: string
    readonly badge?: string
    readonly fallback?: boolean
    readonly canonical?: string
    readonly toc?: readonly TocItem[]
    readonly showToc?: boolean
    readonly searchEnabled?: boolean
    readonly meta: DocsPageMeta
    readonly languages?: readonly DocsLocaleLink[]
    readonly theme?: DocsThemeConfig
    readonly repo?: DocsRepoConfig
    readonly loadSearchIndex?: (
      locale: string,
    ) => Promise<readonly SearchRecord[]>
    readonly children?: Snippet
  }

  let {
    siteTitle,
    siteLogo,
    homeHref = '/',
    locale,
    slug,
    title,
    description,
    badge,
    fallback = false,
    canonical,
    toc = [],
    showToc = true,
    searchEnabled = true,
    meta,
    languages = [],
    theme = { scheme: 'auto' },
    repo,
    loadSearchIndex,
    children,
  }: Props = $props()

  let menuOpen = $state(false)
  let searchOpen = $state(false)

  const themeHeadHtml = $derived(buildThemeInitHead(theme))
  const hasToc = $derived(showToc && toc.length > 0)
  const resolvedHome = $derived(
    meta.collections.find((item) => item.active)?.href ?? homeHref,
  )

  $effect(() => {
    void slug
    menuOpen = false
  })
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html themeHeadHtml}
</svelte:head>

<div class="p-shell">
  <a class="p-skip" href="#p-main-content">
    {docsStrings.nav.skipToContent()}
  </a>

  <DocsHeader
    {siteTitle}
    {siteLogo}
    homeHref={resolvedHome}
    {locale}
    nav={meta.nav}
    versions={meta.versions}
    {languages}
    {theme}
    {repo}
    {searchEnabled}
    {menuOpen}
    onToggleMenu={() => {
      menuOpen = !menuOpen
    }}
    onOpenSearch={() => {
      searchOpen = true
    }}
  />

  <div class="p-shell-body">
    <DocsSidebar
      tree={meta.tree}
      collections={meta.collections}
      nav={meta.nav}
      versions={meta.versions}
      {repo}
      currentSlug={slug}
      open={menuOpen}
      onClose={() => {
        menuOpen = false
      }}
    />

    <main id="p-main-content" class="p-main" tabindex="-1">
      <article class="p-article">
        {#if hasToc}
          <div class="p-toc-inline-wrap">
            <DocsToc items={toc} variant="inline" />
          </div>
        {/if}

        <DocsBreadcrumbs items={meta.breadcrumbs} />

        {#if title || description}
          <header class="p-page-head">
            {#if title}
              <div class="p-page-title-row">
                <h1 class="p-page-title">{title}</h1>
                {#if badge}
                  <span class="p-page-badge">{badge}</span>
                {/if}
              </div>
            {/if}
            {#if description}
              <p class="p-page-lead">{description}</p>
            {/if}
          </header>
        {/if}

        {#if fallback}
          <aside class="p-fallback-banner" role="note">
            <span>{docsStrings.page.untranslated()}</span>
            {#if canonical}
              <a href={canonical} class="p-fallback-link">
                {docsStrings.page.viewOriginal()}
              </a>
            {/if}
          </aside>
        {/if}

        <div class="p-prose">
          {@render children?.()}
        </div>

        {#if meta.editUrl || meta.prev || meta.next}
          <footer class="p-page-foot">
            {#if meta.editUrl}
              <div class="p-page-actions">
                <a
                  href={meta.editUrl}
                  class="p-edit-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Pencil size={13} strokeWidth={2} aria-hidden="true" />
                  <span>{docsStrings.page.editPage()}</span>
                  <ExternalLink
                    size={12}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </a>
              </div>
            {/if}

            <DocsPagination prev={meta.prev} next={meta.next} />
          </footer>
        {/if}
      </article>
    </main>

    {#if hasToc}
      <div class="p-toc-rail-wrap">
        <DocsToc items={toc} variant="rail" />
      </div>
    {/if}
  </div>

  {#if searchEnabled}
    <DocsSearch
      bind:open={searchOpen}
      {locale}
      loadIndex={loadSearchIndex}
    />
  {/if}
</div>

<style>
  :global(html) {
    background: var(--p-bg);
    color: var(--p-fg);
    font-family: var(--p-font-sans);
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  :global(body) {
    margin: 0;
    background: var(--p-bg);
    color: var(--p-fg);
    font-family: var(--p-font-sans);
  }

  :global(*, *::before, *::after) {
    box-sizing: border-box;
  }

  .p-shell {
    min-height: 100dvh;
    background: var(--p-bg);
    color: var(--p-fg);
  }

  .p-shell :global(:focus-visible) {
    outline: 2px solid var(--p-accent);
    outline-offset: 2px;
  }

  .p-skip {
    position: fixed;
    top: -100%;
    left: 1rem;
    z-index: 200;
    padding: 0.5rem 0.875rem;
    border: 1px solid var(--p-accent);
    border-radius: var(--p-radius-sm);
    background: var(--p-bg);
    color: var(--p-fg);
    font-size: var(--p-text-sm);
    font-weight: 600;
    text-decoration: none;
  }

  .p-skip:focus {
    top: 0.75rem;
  }

  .p-shell-body {
    display: flex;
    align-items: flex-start;
    max-width: 92rem;
    margin-inline: auto;
  }

  .p-main {
    flex: 1;
    min-width: 0;
    padding: 2rem clamp(1.25rem, 3vw, 3rem) 4.5rem;
  }

  .p-article {
    width: 100%;
    max-width: var(--p-prose-max);
    margin-inline: auto;
  }

  .p-toc-inline-wrap {
    display: none;
  }

  .p-toc-rail-wrap {
    flex: none;
    align-self: stretch;
  }

  .p-page-head {
    margin-bottom: 1.75rem;
    padding-bottom: 1.375rem;
    border-bottom: 1px solid var(--p-border);
  }

  .p-page-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.65rem;
  }

  .p-page-title {
    margin: 0;
    font-family: var(--p-font-sans);
    font-size: clamp(1.75rem, 1.45rem + 1vw, 2.25rem);
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: var(--p-tracking-heading);
    color: var(--p-fg);
    text-wrap: balance;
  }

  .p-page-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.18rem 0.5rem;
    border: 1px solid color-mix(in oklab, var(--p-accent) 45%, transparent);
    border-radius: var(--p-radius-sm);
    background: var(--p-accent-soft);
    color: var(--p-accent);
    font-family: var(--p-font-mono);
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .p-page-lead {
    margin: 0.75rem 0 0;
    font-size: 1.0625rem;
    line-height: 1.55;
    color: var(--p-fg-muted);
    text-wrap: pretty;
  }

  .p-fallback-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    padding: 0.6875rem 0.9375rem;
    border: 1px solid var(--p-border);
    border-left: 3px solid var(--p-tone-warning);
    border-radius: 0 var(--p-radius-sm) var(--p-radius-sm) 0;
    background: var(--p-surface);
    font-size: var(--p-text-sm);
    color: var(--p-fg-muted);
  }

  .p-fallback-link {
    color: var(--p-accent);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .p-page-foot {
    margin-top: 3rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--p-border);
  }

  .p-page-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }

  .p-edit-link {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--p-fg-muted);
    font-size: var(--p-text-xs);
    font-weight: 600;
    letter-spacing: 0.03em;
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-edit-link:hover,
  .p-edit-link:focus-visible {
    color: var(--p-accent);
  }

  @media (width < 1280px) {
    .p-toc-rail-wrap {
      display: none;
    }

    .p-toc-inline-wrap {
      display: block;
    }
  }

  @media (width < 1024px) {
    .p-main {
      padding-top: 1.5rem;
    }
  }
</style>
