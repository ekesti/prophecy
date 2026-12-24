<!--
  @component
  The three-column docs layout: sidebar, article, table of contents.
  Defaults to system fonts; sites override via `theme.fonts` or `--p-user-font-*`.
-->
<script lang="ts">
  import '../styles/prose.css'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import Check from '@lucide/svelte/icons/check'
  import Copy from '@lucide/svelte/icons/copy'
  import ExternalLink from '@lucide/svelte/icons/external-link'
  import FileText from '@lucide/svelte/icons/file-text'
  import Pencil from '@lucide/svelte/icons/pencil'
  import { setContext } from 'svelte'
  import type { Snippet } from 'svelte'

  import type { ProphecySlots } from '../../plugin'
  import { createClipboard, Dropdown } from '../../ui'
  import { setTocContext } from '../components/toc-context'
  import type { TocItem } from '../markdown'
  import type { DocsPageMeta } from '../nav'
  import { docsStrings } from '../strings'
  import DocsBreadcrumbs from './docs-breadcrumbs.svelte'
  import DocsPagination from './docs-pagination.svelte'
  import DocsSidebar from './docs-sidebar.svelte'
  import DocsToc from './docs-toc.svelte'
  import { isExternalHref, resolveSlotComponent } from './helpers'
  import { reveal } from './motion'
  import PageScrollbar from './page-scrollbar.svelte'
  import { MOBILE_RAIL_QUERY } from './scroll-activity'
  import { getDocsShellState } from './shell-state'

  const IMAGE_ZOOM_KEY = Symbol.for('prophecy:image-zoom')
  const DATE_SENTINEL = '\u0000'
  const WIDE_TOC_QUERY = '(min-width: 88.5rem)'

  export interface Props {
    readonly slug: string
    readonly locale?: string
    readonly title?: string
    readonly description?: string
    readonly cover?: string
    readonly badge?: string
    readonly fallback?: boolean
    readonly canonical?: string
    readonly toc?: readonly TocItem[]
    readonly showToc?: boolean
    readonly markdownPath?: string
    readonly markdownHref?: string
    readonly aiActions?: boolean
    readonly lastUpdated?: string
    readonly imageZoom?: boolean
    readonly meta: DocsPageMeta
    readonly slots?: ProphecySlots
    readonly children?: Snippet
  }

  let {
    slug,
    locale = 'en',
    title,
    description,
    cover,
    badge,
    fallback = false,
    canonical,
    toc = [],
    showToc = true,
    markdownPath,
    markdownHref,
    aiActions = true,
    lastUpdated,
    imageZoom = true,
    meta,
    slots,
    children,
  }: Props = $props()

  setTocContext(() => toc)
  setContext(IMAGE_ZOOM_KEY, () => imageZoom)

  const shell = getDocsShellState()
  const uid = $props.id()
  const printWindowId = `${uid}-print-window`
  let copiedMarkdown = $state(false)
  let copyFailedMarkdown = $state(false)
  let copyingMarkdown = $state(false)
  let isWideToc = $state(true)
  let isMobileRail = $state(false)
  let failTimer: ReturnType<typeof setTimeout> | undefined

  const DocBeforeSlot = $derived(resolveSlotComponent(slots, 'docBefore'))
  const DocAfterSlot = $derived(resolveSlotComponent(slots, 'docAfter'))
  const hasAsideSlots = $derived(
    Boolean(
      resolveSlotComponent(slots, 'asideTop') ||
      resolveSlotComponent(slots, 'asideBottom'),
    ),
  )

  const clipboard = createClipboard({
    onChange(next) {
      copiedMarkdown = next
      if (next) {
        copyFailedMarkdown = false
        clearTimeout(failTimer)
      }
    },
  })

  $effect(() => () => {
    clearTimeout(failTimer)
    clipboard.destroy()
  })

  $effect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const wide = window.matchMedia(WIDE_TOC_QUERY)
    const mobile = window.matchMedia(MOBILE_RAIL_QUERY)
    const sync = (): void => {
      isWideToc = wide.matches
      isMobileRail = mobile.matches
    }

    sync()
    wide.addEventListener('change', sync)
    mobile.addEventListener('change', sync)
    return () => {
      wide.removeEventListener('change', sync)
      mobile.removeEventListener('change', sync)
    }
  })

  $effect(() => {
    if (!shell?.setToc) return
    shell.setToc(hasToc ? toc : [])
    return () => {
      shell.setToc?.(undefined)
    }
  })

  const resolvePath = resolve as (pathname: string) => string

  function resolve_local_markdown_path(
    path: string | undefined,
    href: string | undefined,
  ): string | undefined {
    const candidate =
      path ?? (href && !isExternalHref(href) ? href : undefined)

    if (candidate) {
      return resolvePath(candidate.replace(/^\/+/, ''))
    }
    return href
  }

  function resolve_markdown_url(href: string): string {
    if (isExternalHref(href)) return href
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : page.url.origin

    return new URL(href, origin).href
  }

  function ai_prompt_url(base: string, href: string): string {
    const prompt = `Read ${resolve_markdown_url(href)} and help me answer questions about it.`

    return `${base}?q=${encodeURIComponent(prompt)}`
  }

  function format_updated_date(iso: string, tag: string): string {
    const parsed = new Date(iso)

    if (Number.isNaN(parsed.getTime())) return iso
    try {
      return new Intl.DateTimeFormat(tag, {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }).format(parsed)
    } catch {
      return parsed.toISOString().slice(0, 10)
    }
  }

  function mark_copy_failed(): void {
    copyFailedMarkdown = true
    clearTimeout(failTimer)
    failTimer = setTimeout(() => {
      copyFailedMarkdown = false
    }, 1800)
  }

  async function fetch_and_copy_markdown(path: string): Promise<boolean> {
    try {
      const response = await fetch(path)

      if (!response.ok) return false
      return await clipboard.copy(await response.text())
    } catch {
      return false
    }
  }

  async function handle_copy_markdown(): Promise<void> {
    if (!localMarkdownPath || copyingMarkdown) return
    copyingMarkdown = true
    copyFailedMarkdown = false
    try {
      if (!(await fetch_and_copy_markdown(localMarkdownPath))) {
        mark_copy_failed()
      }
    } finally {
      copyingMarkdown = false
    }
  }

  const hasToc = $derived(showToc && toc.length > 0)
  const localMarkdownPath = $derived(
    resolve_local_markdown_path(markdownPath, markdownHref),
  )
  const promptMarkdownTarget = $derived(markdownHref ?? localMarkdownPath)
  const showAiActions = $derived(
    aiActions !== false && Boolean(localMarkdownPath),
  )
  const claudeHref = $derived(
    promptMarkdownTarget
      ? ai_prompt_url('https://claude.ai/new', promptMarkdownTarget)
      : '',
  )
  const chatGptHref = $derived(
    promptMarkdownTarget
      ? ai_prompt_url('https://chatgpt.com/', promptMarkdownTarget)
      : '',
  )
  const markdownCopyStatus = $derived(
    copiedMarkdown
      ? docsStrings.page.copied()
      : copyFailedMarkdown
        ? docsStrings.page.copyFailed()
        : '',
  )
  const formattedLastUpdated = $derived(
    lastUpdated ? format_updated_date(lastUpdated, locale) : undefined,
  )
  const lastUpdatedParts = $derived(
    docsStrings.page
      .lastUpdated({ date: DATE_SENTINEL })
      .split(DATE_SENTINEL),
  )
  const showTrail = $derived(
    meta.breadcrumbs.length > 1 || meta.breadcrumbs[0]?.title !== title,
  )
  const showRegister = $derived(
    (showTrail && meta.breadcrumbs.length > 0) ||
      Boolean(badge) ||
      showAiActions,
  )
</script>

{#snippet page_ai_control()}
  {#if showAiActions && localMarkdownPath}
    <div class="p-ai-actions">
      <button
        type="button"
        class="p-ai-copy"
        class:is-copied={copiedMarkdown}
        class:is-failed={copyFailedMarkdown}
        disabled={copyingMarkdown}
        onclick={() => {
          void handle_copy_markdown()
        }}
      >
        {#if copiedMarkdown}
          <Check size={12} strokeWidth={2.2} aria-hidden="true" />
          <span>{docsStrings.page.copied()}</span>
        {:else if copyFailedMarkdown}
          <Copy size={12} strokeWidth={2} aria-hidden="true" />
          <span>{docsStrings.page.copyFailed()}</span>
        {:else}
          <Copy size={12} strokeWidth={2} aria-hidden="true" />
          <span>{docsStrings.page.copyMarkdown()}</span>
        {/if}
      </button>
      <span class="p-sr-only" role="status" aria-live="polite">
        {markdownCopyStatus}
      </span>
      <Dropdown
        label={docsStrings.page.aiActions()}
        menuLabel={docsStrings.page.aiActions()}
        align="end"
        chevronSize={12}
        class="p-ai-dropdown"
        triggerClass="p-ai-menu-btn"
        menuClass="p-ai-menu"
      >
        {#snippet trigger()}{/snippet}
        {#snippet menu({ close })}
          <li role="none">
            <a
              href={localMarkdownPath}
              role="menuitem"
              class="p-ai-menu-item"
              target="_blank"
              rel="noopener noreferrer"
              onclick={close}
            >
              <FileText size={13} strokeWidth={2} aria-hidden="true" />
              <span>{docsStrings.page.viewMarkdown()}</span>
            </a>
          </li>
          <li role="none">
            <a
              href={claudeHref}
              role="menuitem"
              class="p-ai-menu-item"
              target="_blank"
              rel="noopener noreferrer"
              onclick={close}
            >
              <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
              <span>{docsStrings.page.openInClaude()}</span>
            </a>
          </li>
          <li role="none">
            <a
              href={chatGptHref}
              role="menuitem"
              class="p-ai-menu-item"
              target="_blank"
              rel="noopener noreferrer"
              onclick={close}
            >
              <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
              <span>{docsStrings.page.openInChatGpt()}</span>
            </a>
          </li>
        {/snippet}
      </Dropdown>
    </div>
  {/if}
{/snippet}

<div class="p-shell-body">
  <DocsSidebar
    home={meta.home}
    pages={meta.pages}
    tree={meta.tree}
    collections={meta.collections}
    outlines={meta.outlines}
    currentSlug={slug}
    {slots}
  />

  <main id="p-main-content" class="p-main" tabindex="-1">
    {#key slug}
      <article
        class="p-article"
        data-image-zoom={imageZoom === false ? 'off' : undefined}
        in:reveal={'page'}
      >
        {#if hasToc}
          <div class="p-toc-inline-wrap">
            <DocsToc
              items={toc}
              variant="inline"
              observe={!isWideToc && !isMobileRail}
            />
          </div>
        {/if}

        {#if title || description}
          <header class="p-page-head" class:illustrated={cover}>
            <div class="p-page-title-row">
              {#if showRegister}
                <div class="p-register">
                  <div class="p-register-start">
                    {#if showTrail && meta.breadcrumbs.length}
                      <DocsBreadcrumbs items={meta.breadcrumbs} />
                    {:else if badge}
                      <span class="p-page-badge">{badge}</span>
                    {/if}
                  </div>
                  {@render page_ai_control()}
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
        {:else if meta.breadcrumbs.length || showAiActions}
          <div class="p-register">
            <div class="p-register-start">
              {#if meta.breadcrumbs.length}
                <DocsBreadcrumbs items={meta.breadcrumbs} />
              {/if}
            </div>
            {@render page_ai_control()}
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

        {#if DocBeforeSlot}
          <div class="p-doc-slot">
            <DocBeforeSlot />
          </div>
        {/if}

        <div class="p-prose">
          {@render children?.()}
        </div>

        {#if DocAfterSlot}
          <div class="p-doc-slot">
            <DocAfterSlot />
          </div>
        {/if}

        {#if meta.editUrl || formattedLastUpdated || meta.prev || meta.next}
          <footer class="p-page-foot">
            {#if meta.editUrl || formattedLastUpdated}
              <div class="p-page-actions">
                {#if formattedLastUpdated && lastUpdated}
                  <span class="p-last-updated">
                    {lastUpdatedParts[0]}<time datetime={lastUpdated}>
                      {formattedLastUpdated}
                    </time>{lastUpdatedParts[1] ?? ''}
                  </span>
                {/if}
                {#if meta.editUrl}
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
                {/if}
              </div>
            {/if}

            <DocsPagination prev={meta.prev} next={meta.next} />
          </footer>
        {/if}
      </article>
    {/key}
  </main>

  {#if hasToc || hasAsideSlots}
    <div class="p-toc-rail-wrap">
      <DocsToc items={toc} variant="rail" observe={isWideToc} {slots} />
    </div>
  {/if}
</div>

<PageScrollbar />

<style>
  /* The page fills the narrowed frame; the nav and the contents float
     in panes beside it. */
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
    flex-wrap: nowrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    min-width: 0;
    margin-bottom: 0.875rem;
    color: var(--p-fg-subtle);
  }

  .p-register-start {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.375rem 0.625rem;
    min-width: 0;
    overflow: hidden;
  }

  .p-ai-actions {
    display: inline-flex;
    align-items: center;
    flex: none;
    margin-left: auto;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-xs);
    background: var(--p-surface);
  }

  .p-ai-copy {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    height: 1.75rem;
    padding-inline: 0.55rem;
    border: 0;
    border-right: 1px solid var(--p-border);
    border-radius: var(--p-radius-xs) 0 0 var(--p-radius-xs);
    background: transparent;
    color: var(--p-fg-muted);
    font-family: inherit;
    font-size: var(--p-text-xs);
    font-weight: 550;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-ai-copy:hover,
  .p-ai-copy:focus-visible {
    background: var(--p-hover);
    color: var(--p-fg);
  }

  .p-ai-copy.is-copied {
    color: var(--p-tone-tip);
  }

  .p-ai-copy.is-failed {
    color: var(--p-tone-danger);
  }

  .p-ai-actions :global(.p-ai-menu-btn) {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
    border: 0;
    border-radius: 0 var(--p-radius-xs) var(--p-radius-xs) 0;
    background: transparent;
    color: var(--p-fg-muted);
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  @media (pointer: coarse) {
    .p-ai-copy::after {
      content: '';
      position: absolute;
      inset: -8px 0;
    }

    .p-ai-actions :global(.p-ai-menu-btn)::after {
      content: '';
      position: absolute;
      inset: -8px -4px;
    }
  }

  .p-ai-actions :global(.p-ai-menu-btn:hover),
  .p-ai-actions :global(.p-ai-menu-btn:focus-visible),
  .p-ai-actions :global(.p-ai-menu-btn[aria-expanded='true']) {
    background: var(--p-hover);
    color: var(--p-fg);
  }

  :global(.p-ai-menu) {
    min-width: 11.5rem;
    padding: 0.25rem;
    font-family: var(--p-font-sans);
    background: var(--p-menu-bg);
    color: var(--p-menu-fg, var(--p-fg));
    border: 1px solid var(--p-menu-border);
    border-radius: var(--p-radius-sm);
    box-shadow: var(--p-menu-shadow);
    --p-focus-ring: var(--p-accent);
  }

  .p-ai-menu-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.45rem 0.625rem;
    border-radius: var(--p-radius-xs);
    color: var(--p-fg-muted);
    font-size: var(--p-text-xs);
    font-weight: 550;
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-ai-menu-item:hover,
  .p-ai-menu-item:focus-visible {
    background: var(--p-hover);
    color: var(--p-fg);
  }

  .p-ai-menu-item:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: -2px;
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

  @container article (width < 30rem) {
    .illustrated .p-register {
      grid-column: 1 / -1;
      grid-row: 1;
      align-self: stretch;
    }

    .illustrated .p-page-title {
      grid-column: 1;
      grid-row: 2;
      align-self: center;
    }

    .illustrated .p-page-title:first-child {
      grid-row: 1;
    }

    .p-print {
      grid-area: 2 / 2;
    }

    .illustrated:not(:has(.p-register)) .p-print {
      grid-area: 1 / 2;
    }

    .illustrated .p-page-lead {
      grid-row: 3;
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
    flex-wrap: nowrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1rem;
    min-width: 0;
  }

  .p-last-updated {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--p-fg-subtle);
    font-size: var(--p-text-xs);
    font-weight: 500;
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

  .p-edit-link:only-child {
    margin-left: auto;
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

  /* On phones the floating mobile rail owns TOC and navigation, so the
     top inline disclosure is retired. */
  @media (width < 40rem) {
    .p-toc-inline-wrap {
      display: none;
    }
  }
</style>
