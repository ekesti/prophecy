<!--
  @component
  Dismissible localized site-wide announcement banner rendered above the
  navigation bar inside `SiteShell`. Persists dismissal in `localStorage`
  keyed by `banner.id`.
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import X from '@lucide/svelte/icons/x'

  import { docsStrings } from '#src/docs/strings'

  import { BANNER_STORAGE_PREFIX, linkAttrs } from './helpers'
  import type { DocsBannerConfig } from './helpers'

  export interface Props {
    readonly banner: DocsBannerConfig
    readonly onDismiss?: () => void
  }

  let { banner, onDismiss }: Props = $props()

  let dismissed = $state(false)

  const storageKey = $derived(`${BANNER_STORAGE_PREFIX}${banner.id}`)

  function read_dismissed(key: string): boolean {
    if (typeof localStorage === 'undefined') return false
    try {
      return localStorage.getItem(key) === '1'
    } catch {
      return false
    }
  }

  function persist_dismissed(key: string): void {
    if (typeof localStorage === 'undefined') return
    try {
      localStorage.setItem(key, '1')
    } catch {
      // Ignore storage errors in private browsing modes.
    }
  }

  function sync_root_banner_attr(isDismissed: boolean, id: string): void {
    if (typeof document === 'undefined') return
    const { dataset } = document.documentElement

    if (isDismissed) {
      dataset.bannerDismissed = id
    } else if (dataset.bannerDismissed !== undefined) {
      delete dataset.bannerDismissed
    }
  }

  function dismiss(): void {
    dismissed = true
    persist_dismissed(storageKey)
    sync_root_banner_attr(true, banner.id)
    onDismiss?.()
  }

  $effect(() => {
    const next = banner.dismissible ? read_dismissed(storageKey) : false

    dismissed = next
    sync_root_banner_attr(next, banner.id)
  })
</script>

{#if !dismissed}
  <div
    class="p-site-banner"
    data-tone={banner.tone}
    role="region"
    aria-label={docsStrings.banner.label()}
  >
    <div class="p-banner-inner">
      {#if banner.href}
        <a {...linkAttrs(banner.href)} class="p-banner-link">
          <span class="p-banner-text">{banner.text}</span>
          <ArrowRight
            size={13}
            strokeWidth={2}
            class="p-banner-arrow"
            aria-hidden="true"
          />
        </a>
      {:else}
        <span class="p-banner-text">{banner.text}</span>
      {/if}
    </div>

    {#if banner.dismissible}
      <button
        type="button"
        class="p-banner-dismiss"
        aria-label={docsStrings.banner.dismiss()}
        onclick={dismiss}
      >
        <X size={14} strokeWidth={2} aria-hidden="true" />
      </button>
    {/if}
  </div>
{/if}

<style>
  :global(:root[data-banner-dismissed]) .p-site-banner {
    display: none;
  }

  .p-site-banner {
    --p-banner-tone: var(--p-accent);
    --p-banner-link-hover: var(--p-accent-text, var(--p-banner-tone));
    position: relative;
    z-index: 51;
    display: grid;
    grid-template-columns: 1.75rem minmax(0, 1fr) 1.75rem;
    align-items: center;
    gap: 0.5rem;
    width: var(--p-sheet-w);
    min-height: var(--p-banner-h, 2.375rem);
    margin-left: var(--p-sheet-x);
    padding: 0.4375rem clamp(1rem, 2.5vw, 1.5rem);
    border-bottom: 1px solid
      color-mix(in oklab, var(--p-banner-tone) 24%, var(--p-border));
    background: color-mix(in oklab, var(--p-banner-tone) 10%, var(--p-bg));
    color: var(--p-fg);
    font-size: var(--p-text-xs);
    line-height: 1.45;
  }

  .p-site-banner[data-tone='info'] {
    --p-banner-tone: var(--p-tone-info);
    --p-banner-link-hover: var(--p-tone-info);
  }

  .p-site-banner[data-tone='warning'] {
    --p-banner-tone: var(--p-tone-warning);
    --p-banner-link-hover: var(--p-tone-warning);
  }

  .p-banner-inner {
    grid-column: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    text-align: center;
  }

  .p-banner-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    min-width: 0;
    color: inherit;
    font-weight: 550;
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-banner-link:hover,
  .p-banner-link:focus-visible {
    color: var(--p-banner-link-hover);
  }

  .p-banner-link :global(.p-banner-arrow) {
    flex: none;
    transition: translate var(--p-dur) var(--p-ease);
  }

  .p-banner-link:hover :global(.p-banner-arrow) {
    translate: 2px 0;
  }

  .p-banner-text {
    font-weight: 500;
  }

  .p-banner-dismiss {
    position: relative;
    grid-column: 3;
    justify-self: end;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    padding: 0;
    border: 0;
    border-radius: var(--p-radius-xs);
    background: transparent;
    color: color-mix(in oklab, var(--p-fg) 80%, var(--p-bg));
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  @media (pointer: coarse) {
    .p-banner-dismiss::after {
      content: '';
      position: absolute;
      inset: -10px;
    }
  }

  .p-banner-dismiss:hover,
  .p-banner-dismiss:focus-visible {
    background: var(--p-hover);
    color: var(--p-fg);
  }

  @media (width < 640px) {
    .p-site-banner {
      grid-template-columns: minmax(0, 1fr) auto;
      padding-inline: var(--p-gutter);
    }

    .p-banner-inner {
      grid-column: 1;
      justify-content: flex-start;
      text-align: left;
    }

    .p-banner-dismiss {
      grid-column: 2;
    }
  }
</style>
