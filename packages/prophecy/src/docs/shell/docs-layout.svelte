<!--
  @component
  The three-column docs layout: sidebar, article, table of contents.
  Defaults to system fonts; sites override via `theme.fonts` or `--p-user-font-*`.
-->
<script lang="ts">
  import '#src/docs/styles/prose.css'
  import ExternalLink from '@lucide/svelte/icons/external-link'
  import Pencil from '@lucide/svelte/icons/pencil'
  import type { Snippet } from 'svelte'

  import type { TocItem } from '#src/docs/markdown.ts'
  import type { DocsPageMeta, NavSection } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  import DocsBreadcrumbs from './docs-breadcrumbs.svelte'
  import DocsPagination from './docs-pagination.svelte'
  import DocsSidebar from './docs-sidebar.svelte'
  import DocsToc from './docs-toc.svelte'
  import type { DocsRepoConfig } from './helpers.ts'
  import { reveal } from './motion.ts'
  import PageScrollbar from './page-scrollbar.svelte'
  import { getDocsShellState } from './shell-state.ts'

  interface Props {
    readonly slug: string
    readonly title?: string
    readonly description?: string
    readonly cover?: string
    readonly badge?: string
    readonly fallback?: boolean
    readonly canonical?: string
    readonly toc?: readonly TocItem[]
    readonly showToc?: boolean
    readonly meta: DocsPageMeta
    readonly nav?: readonly NavSection[]
    readonly repo?: DocsRepoConfig
    readonly children?: Snippet
  }

  let {
    slug,
    title,
    description,
    cover,
    badge,
    fallback = false,
    canonical,
    toc = [],
    showToc = true,
    meta,
    nav = [],
    repo,
    children,
  }: Props = $props()

  const uid = $props.id()
  const printWindowId = `${uid}-print-window`
  const shell = getDocsShellState()

  let localMenuOpen = $state(false)

  const menuOpen = $derived(shell ? shell.menuOpen : localMenuOpen)
  const closeMenu = () => {
    if (shell) {
      shell.closeMenu()
      return
    }
    localMenuOpen = false
  }
  const hasToc = $derived(showToc && toc.length > 0)
  const showTrail = $derived(
    meta.breadcrumbs.length > 1 || meta.breadcrumbs[0]?.title !== title,
  )

  $effect(() => {
    void slug
    closeMenu()
  })
</script>

<div class="p-shell-body">
  <DocsSidebar
    home={meta.home}
    pages={meta.pages}
    tree={meta.tree}
    collections={meta.collections}
    outlines={meta.outlines}
    {nav}
    versions={meta.versions}
    {repo}
    currentSlug={slug}
    open={menuOpen}
    onClose={closeMenu}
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
              <svg class="p-print" viewBox="0 0 168 120" aria-hidden="true">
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

<PageScrollbar />

<style>
  /* The page fills the narrowed frame; the nav and the contents float
     in panes beside it. */
  .p-shell-body {
    padding-top: var(--p-header-h);
  }

  .p-main {
    min-width: 0;
    padding: var(--p-inset) clamp(1.5rem, 4vw, 2.75rem) 4rem;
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

  /* Below this the frame cannot sit centred between both panes: the
     contents move into the page. */
  @media (width < 88.5rem) {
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
