<!--
  @component
  Responsive 3-column Ekesti-derived documentation shell for Prophecy Docs.
  Imports fonts and design tokens ONLY here so non-docs sites pay zero bytes.
-->
<script lang="ts">
  import '@fontsource-variable/archivo/standard.css'
  import '@fontsource-variable/inter'
  import '@fontsource/ibm-plex-mono/400.css'
  import '@fontsource/ibm-plex-mono/500.css'
  import '#src/ui/chrome.css'
  import '#src/docs/styles/tokens.css'
  import '#src/docs/styles/prose.css'
  import ExternalLink from '@lucide/svelte/icons/external-link'
  import Pencil from '@lucide/svelte/icons/pencil'
  import type { Snippet } from 'svelte'

  import type { TocItem } from '#src/docs/markdown.ts'
  import type { DocsPageMeta } from '#src/docs/nav.ts'
  import type { SearchRecord } from '#src/docs/search-client.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { Icon, SiteLogo } from '#src/spec/schema.ts'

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
  import { reveal } from './motion.ts'
  import PageScrollbar from './page-scrollbar.svelte'

  interface Props {
    readonly siteTitle: string
    readonly siteLogo?: SiteLogo
    readonly siteSecondaryLogo?: Icon
    readonly secondaryLogo?: Snippet
    readonly homeHref?: string
    readonly locale: string
    readonly slug: string
    readonly title?: string
    readonly description?: string
    readonly cover?: string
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
    siteSecondaryLogo,
    secondaryLogo,
    homeHref = '/',
    locale,
    slug,
    title,
    description,
    cover,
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

  const uid = $props.id()
  const printWindowId = `${uid}-print-window`

  let menuOpen = $state(false)
  let searchOpen = $state(false)

  const themeHeadHtml = $derived(buildThemeInitHead(theme))
  const hasToc = $derived(showToc && toc.length > 0)
  const showTrail = $derived(
    meta.breadcrumbs.length > 1 || meta.breadcrumbs[0]?.title !== title,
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
    {siteSecondaryLogo}
    {secondaryLogo}
    {homeHref}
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
      home={meta.home}
      tree={meta.tree}
      collections={meta.collections}
      outlines={meta.outlines}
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
      {#key slug}
        <article class="p-article" in:reveal={'page'}>
          {#if hasToc}
            <div class="p-toc-inline-wrap">
              <DocsToc items={toc} variant="inline" />
            </div>
          {/if}

          {#if title || description}
            <header class="p-page-head" class:illustrated={cover}>
              <div class="p-page-title-row">
                {#if (showTrail && meta.breadcrumbs.length) || badge}
                  <div class="p-register">
                    {#if showTrail && meta.breadcrumbs.length}
                      <DocsBreadcrumbs items={meta.breadcrumbs} />
                    {:else if badge}
                      <span class="p-page-badge">{badge}</span>
                    {/if}
                  </div>
                {/if}
                {#if title}
                  <h1 class="p-page-title">{title}</h1>
                {/if}
                {#if description}
                  <p class="p-page-lead">{description}</p>
                {/if}
              </div>
              {#if cover}
                <svg
                  class="p-print"
                  viewBox="0 0 168 120"
                  aria-hidden="true"
                >
                  <clipPath id={printWindowId}>
                    <path
                      d="M48 0H160Q168 0 168 8V112Q168 120 160 120H48Q44 120 41 116L3 66Q-1 60 3 54L41 4Q44 0 48 0Z"
                    />
                  </clipPath>
                  <image
                    href={cover}
                    width="168"
                    height="120"
                    preserveAspectRatio="xMidYMid slice"
                    clip-path={`url(#${printWindowId})`}
                  />
                </svg>
              {/if}
            </header>
          {:else if meta.breadcrumbs.length}
            <div class="p-register">
              <DocsBreadcrumbs items={meta.breadcrumbs} />
            </div>
          {/if}

          {#if fallback}
            <aside class="p-fallback-banner" role="note">
              <span>{docsStrings.page.untranslated()}</span>
              {#if canonical}
                <a
                  href={canonical}
                  class="p-fallback-link"
                  data-sveltekit-reload
                >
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
      {/key}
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

  <PageScrollbar />
</div>

<style>
  :global(html) {
    background: var(--p-bg);
    color: var(--p-fg);
    font-family: var(--p-font-sans);
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  @media (pointer: fine) and (forced-colors: none) {
    :global(html) {
      scrollbar-width: none;
    }

    :global(html::-webkit-scrollbar) {
      display: none;
    }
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
    isolation: isolate;
    min-height: 100dvh;
    background-color: var(--p-bg);
    color: var(--p-fg);
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  @media screen and (width >= 1024px) {
    .p-shell::before {
      content: '';
      position: fixed;
      inset: var(--p-header-h) 0 0;
      z-index: -1;
      pointer-events: none;
      --dot: color-mix(in oklab, var(--p-fg) 6.5%, transparent);
      --mark: color-mix(in oklab, var(--p-fg) 5%, transparent);
      --rail: max(var(--p-sidebar-w), calc(50% - 26rem));
      background-image:
        radial-gradient(ellipse 4px 1px, var(--mark) 50%, transparent 100%),
        radial-gradient(ellipse 1px 4px, var(--mark) 50%, transparent 100%),
        radial-gradient(circle, var(--dot) 0.75px, transparent 1.15px);
      background-size:
        162px 162px,
        162px 162px,
        18px 18px;
      mask-image: linear-gradient(to right, black, transparent var(--rail));
    }
  }

  @media screen and (width >= 1180px) {
    .p-shell:has(.p-toc-rail-wrap)::before {
      mask-image: linear-gradient(
        to right,
        black 0%,
        #0008 calc(var(--rail) * 0.65),
        transparent calc(var(--rail) + 2rem),
        transparent calc(100% - var(--rail) - 2rem),
        #0008 calc(100% - var(--rail) * 0.65),
        black 100%
      );
    }
  }

  .p-shell :global(:focus-visible) {
    outline: 2px solid var(--p-focus-ring);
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
    max-width: 94rem;
    margin-inline: auto;
    padding-top: var(--p-header-h);
  }

  .p-main {
    flex: 1;
    min-width: 0;
    padding: var(--p-inset) clamp(1.5rem, 3vw, 3rem) 5rem;
  }

  .p-article {
    width: 100%;
    container: article / inline-size;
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
    margin-bottom: 1.375rem;
    padding-bottom: 1.375rem;
    border-bottom: 1px solid var(--p-border);
  }

  .illustrated {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 24%;
    align-items: center;
    column-gap: 2rem;
  }

  .p-print {
    width: 100%;
    display: block;
  }

  .p-register {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem 0.625rem;
    min-width: 0;
    margin-bottom: 0.875rem;
    color: var(--p-fg-subtle);
  }

  .p-page-title {
    margin: 0;
    font-family: var(--p-font-display);
    font-size: clamp(1.875rem, 5.65cqi, 2.5rem);
    font-stretch: 98%;
    font-weight: 655;
    line-height: 1.14;
    letter-spacing: -0.038em;
    overflow-wrap: break-word;
    text-wrap: balance;
  }

  .p-page-title:lang(zh),
  .p-page-title:lang(ja) {
    line-height: 1.28;
  }

  .p-page-badge {
    display: inline-flex;
    align-items: center;
    color: var(--p-accent);
    font-size: 0.8125rem;
    font-weight: 550;
    line-height: 1.3;
    white-space: nowrap;
  }

  .p-page-lead {
    margin: 0.75rem 0 0;
    font-size: 1.0625rem;
    line-height: 1.6;
    letter-spacing: -0.012em;
    color: var(--p-fg-muted);
    text-wrap: pretty;
    overflow-wrap: break-word;
  }

  @container article (width < 36rem) {
    .illustrated {
      grid-template-columns: minmax(0, 1fr) 23%;
      gap: 0.625rem 0.75rem;
    }

    .illustrated .p-page-title-row {
      display: contents;
    }

    .p-print {
      grid-area: 1 / 2 / 3;
    }

    .illustrated .p-register {
      margin: 0;
      align-self: end;
    }

    .illustrated .p-page-title {
      font-size: clamp(1.625rem, 8cqi, 2.125rem);
      align-self: start;
    }

    .illustrated .p-page-title:first-child {
      grid-row: 1 / 3;
      align-self: center;
    }

    .illustrated .p-page-lead {
      grid-column: 1 / -1;
      margin: 0.25rem 0 0;
      font-size: 1rem;
    }
  }

  .p-fallback-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    padding: 0.6875rem 0.9375rem;
    border-radius: var(--p-radius-md);
    background: color-mix(in oklab, var(--p-tone-warning) 7%, transparent);
    font-size: var(--p-text-sm);
    color: var(--p-fg-muted);
  }

  .p-fallback-link {
    color: var(--p-accent);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    white-space: nowrap;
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
    white-space: nowrap;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-edit-link :global(svg) {
    flex: none;
  }

  .p-edit-link:hover,
  .p-edit-link:focus-visible {
    color: var(--p-accent);
  }

  @media (width < 1180px) {
    .p-toc-rail-wrap {
      display: none;
    }

    .p-toc-inline-wrap {
      display: block;
    }
  }

  @media (width < 1024px) {
    .p-main {
      padding: var(--p-inset) var(--p-gutter) 3rem;
    }
  }
</style>
