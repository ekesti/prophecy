<!--
  @component
  Styled error view (404 and unexpected errors) rendered inside `SiteShell`
  or standalone when a site has no custom `+error.svelte`.
-->
<script lang="ts">
  import '#src/ui/chrome.css'
  import '#src/docs/styles/tokens.css'
  import ArrowLeft from '@lucide/svelte/icons/arrow-left'
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'
  import Search from '@lucide/svelte/icons/search'

  import type { NavSection } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  import { isExternalHref, linkAttrs } from './helpers.ts'

  interface Props {
    readonly status?: number
    readonly message?: string
    readonly pathname?: string
    readonly homeHref?: string
    readonly nav?: readonly NavSection[]
    readonly onSearch?: () => void
  }

  let {
    status = 404,
    message,
    pathname,
    homeHref = '/',
    nav = [],
    onSearch,
  }: Props = $props()

  const isNotFound = $derived(status === 404)
  const heading = $derived(
    isNotFound
      ? docsStrings.error.notFoundTitle()
      : docsStrings.error.genericTitle(),
  )
  const body = $derived(
    isNotFound
      ? docsStrings.error.notFoundBody()
      : docsStrings.error.genericBody(),
  )
  const detail = $derived.by(() => {
    const trimmed = message?.trim()
    const redundant = isNotFound ? /^not found$/i : /^internal error$/i

    if (!trimmed || redundant.test(trimmed)) return undefined
    return trimmed
  })
  const quickLinks = $derived(
    nav.filter((item) => item.href !== homeHref).slice(0, 6),
  )
</script>

<main id="p-main-content" class="p-error" tabindex="-1">
  <div class="p-error-inner">
    <div class="p-error-kicker">
      <span class="p-error-code p-tabular">{status}</span>
      <span class="p-error-rule" aria-hidden="true"></span>
    </div>

    <h1 class="p-error-title">{heading}</h1>
    <p class="p-error-body">{body}</p>

    {#if detail}
      <p class="p-error-detail">{detail}</p>
    {/if}

    {#if isNotFound && pathname}
      <p class="p-error-path"><code>{pathname}</code></p>
    {/if}

    <div class="p-error-actions">
      <a href={homeHref} class="p-error-btn is-primary">
        <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
        <span>{docsStrings.error.goHome()}</span>
      </a>

      {#if onSearch}
        <button
          type="button"
          class="p-error-btn is-secondary"
          onclick={onSearch}
        >
          <Search size={14} strokeWidth={2} aria-hidden="true" />
          <span>{docsStrings.error.searchDocs()}</span>
          <kbd class="p-error-kbd">{docsStrings.search.shortcut()}</kbd>
        </button>
      {/if}
    </div>

    {#if quickLinks.length > 0}
      <nav class="p-error-links" aria-label={docsStrings.error.explore()}>
        <span class="p-error-links-label">
          {docsStrings.error.explore()}
        </span>
        <ul class="p-error-links-list">
          {#each quickLinks as item (`${item.href}-${item.label}`)}
            {@const external = isExternalHref(item.href)}
            <li>
              <a {...linkAttrs(item.href)} class="p-error-chip">
                <span>{item.label}</span>
                {#if external}
                  <ArrowUpRight
                    size={13}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                {/if}
              </a>
            </li>
          {/each}
        </ul>
      </nav>
    {/if}
  </div>
</main>

<style>
  :global(body:not(:has(.p-shell))) {
    margin: 0;
    background: var(--p-bg);
    color: var(--p-fg);
    font-family: var(--p-font-sans);
    -webkit-font-smoothing: antialiased;
  }

  .p-error {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: calc(100dvh - var(--p-header-h) - 18rem);
    padding: clamp(3rem, 8vw, 5.5rem) clamp(1.25rem, 3vw, 2.5rem);
  }

  :global(body:not(:has(.p-shell))) .p-error {
    min-height: 100dvh;
  }

  .p-error-inner {
    width: 100%;
    max-width: 34rem;
  }

  .p-error-kicker {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    margin-bottom: 1.25rem;
  }

  .p-error-code {
    color: var(--p-accent);
    font-family: var(--p-font-mono);
    font-size: 0.875rem;
    font-weight: 600;
    letter-spacing: 0.08em;
  }

  .p-error-rule {
    flex: 1;
    height: 1px;
    background: var(--p-border);
  }

  .p-error-title {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: clamp(1.875rem, 3.6vw, 2.5rem);
    font-weight: 680;
    line-height: 1.15;
    letter-spacing: -0.03em;
  }

  .p-error-body {
    margin: 0.875rem 0 0;
    color: var(--p-fg-muted);
    font-size: var(--p-text-base);
    line-height: 1.65;
  }

  .p-error-detail {
    margin: 0.625rem 0 0;
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: var(--p-text-xs);
    line-height: 1.5;
    overflow-wrap: break-word;
  }

  .p-error-path {
    margin: 1rem 0 0;
  }

  .p-error-path code {
    display: inline-block;
    max-width: 100%;
    padding: 0.25rem 0.625rem;
    overflow-wrap: anywhere;
    border-radius: var(--p-radius-xs);
    background: var(--p-surface);
    box-shadow: inset 0 0 0 1px var(--p-border);
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  .p-error-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.625rem;
    margin-top: 1.75rem;
  }

  .p-error-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    height: 2.375rem;
    padding-inline: 1rem;
    border: 0;
    border-radius: var(--p-radius-sm);
    font-family: inherit;
    font-size: var(--p-text-sm);
    font-weight: 550;
    line-height: 1;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease),
      box-shadow var(--p-dur) var(--p-ease),
      opacity var(--p-dur) var(--p-ease);
  }

  .p-error-btn.is-primary {
    background: var(--p-fg);
    color: var(--p-bg);
  }

  .p-error-btn.is-primary:hover,
  .p-error-btn.is-primary:focus-visible {
    opacity: 0.88;
  }

  .p-error-btn.is-secondary {
    padding-right: 0.5rem;
    background: var(--p-raised);
    box-shadow: inset 0 0 0 1px var(--p-border-strong);
    color: var(--p-fg-muted);
  }

  .p-error-btn.is-secondary:hover,
  .p-error-btn.is-secondary:focus-visible {
    background: var(--p-surface);
    color: var(--p-fg);
  }

  .p-error-kbd {
    display: inline-grid;
    place-items: center;
    min-width: 1.375rem;
    height: 1.375rem;
    padding-inline: 0.25rem;
    border-radius: 4px;
    background: var(--p-surface);
    box-shadow: inset 0 0 0 1px var(--p-border-strong);
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1;
  }

  .p-error-links {
    margin-top: 2.25rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--p-border);
  }

  .p-error-links-label {
    display: block;
    margin-bottom: 0.75rem;
    color: var(--p-fg-subtle);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .p-error-links-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-error-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    height: 2rem;
    padding-inline: 0.75rem;
    border-radius: var(--p-radius-xs);
    background: var(--p-surface);
    box-shadow: inset 0 0 0 1px var(--p-border);
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease),
      box-shadow var(--p-dur) var(--p-ease);
  }

  .p-error-chip:hover,
  .p-error-chip:focus-visible {
    background: var(--p-surface-2);
    box-shadow: inset 0 0 0 1px var(--p-border-strong);
    color: var(--p-fg);
  }
</style>
