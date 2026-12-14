<!--
  @component
  Accessible locale switcher dropdown for multi-locale Prophecy Docs sites.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import Globe from '@lucide/svelte/icons/globe'

  import { docsStrings } from '#src/docs/strings.ts'

  import { localeDisplayName } from './helpers.ts'
  import type { DocsLocaleLink } from './helpers.ts'

  interface Props {
    readonly locale: string
    readonly languages: readonly DocsLocaleLink[]
    readonly class?: string
  }

  let { locale, languages, class: className = '' }: Props = $props()

  let open = $state(false)
  let rootEl = $state<HTMLDivElement | undefined>(undefined)

  function toggle(): void {
    open = !open
  }

  function close(): void {
    open = false
  }

  function handleWindowClick(event: MouseEvent): void {
    if (!open || !rootEl) return
    if (!rootEl.contains(event.target as Node | null)) open = false
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (open && event.key === 'Escape') open = false
  }
</script>

<svelte:window
  onclick={handleWindowClick}
  onkeydown={handleWindowKeydown}
/>

{#if languages.length > 1}
  <div class="p-dropdown {className}" bind:this={rootEl}>
    <button
      type="button"
      class="p-dropdown-trigger"
      aria-label={docsStrings.nav.languages()}
      aria-expanded={open}
      aria-haspopup="menu"
      onclick={toggle}
    >
      <Globe size={14} strokeWidth={1.9} aria-hidden="true" />
      <span class="p-dropdown-code">{locale.toUpperCase()}</span>
      <ChevronDown
        size={13}
        strokeWidth={2}
        class="p-dropdown-caret {open ? 'is-open' : ''}"
        aria-hidden="true"
      />
    </button>

    {#if open}
      <ul
        class="p-dropdown-menu"
        role="menu"
        aria-label={docsStrings.nav.languages()}
      >
        {#each languages as item (item.locale)}
          {@const active = item.locale === locale}
          <li role="none">
            <a
              href={item.href}
              hreflang={item.locale}
              role="menuitem"
              class="p-dropdown-item"
              class:is-active={active}
              aria-current={active ? 'page' : undefined}
              onclick={close}
            >
              <span class="p-dropdown-item-name">
                {localeDisplayName(item.locale)}
              </span>
              <span class="p-dropdown-item-meta">
                <span class="p-dropdown-tag">{item.locale}</span>
                {#if active}
                  <Check size={13} strokeWidth={2.2} aria-hidden="true" />
                {/if}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}

<style>
  .p-dropdown {
    position: relative;
  }

  .p-dropdown-trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    height: 32px;
    padding: 0 0.55rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    background: var(--p-surface);
    color: var(--p-fg-muted);
    font-family: var(--p-font-sans);
    font-size: var(--p-text-xs);
    font-weight: 600;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-dropdown-trigger:hover,
  .p-dropdown-trigger:focus-visible,
  .p-dropdown-trigger[aria-expanded='true'] {
    border-color: var(--p-border-strong);
    background: var(--p-surface-2);
    color: var(--p-fg);
  }

  .p-dropdown-code {
    font-family: var(--p-font-mono);
    font-size: 0.72rem;
  }

  .p-dropdown-trigger :global(.p-dropdown-caret) {
    transition: rotate var(--p-dur) var(--p-ease);
  }

  .p-dropdown-trigger :global(.p-dropdown-caret.is-open) {
    rotate: 180deg;
  }

  .p-dropdown-menu {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 60;
    min-width: 11.5rem;
    margin: 0;
    padding: 0.3rem;
    list-style: none;
    border: 1px solid var(--p-border-strong);
    border-radius: var(--p-radius-md);
    background: var(--p-bg);
    box-shadow: 0 10px 28px color-mix(in oklab, #000 18%, transparent);
  }

  .p-dropdown-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.45rem 0.6rem;
    border-radius: var(--p-radius-sm);
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    text-decoration: none;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-dropdown-item:hover,
  .p-dropdown-item:focus-visible {
    background: var(--p-surface);
    color: var(--p-fg);
  }

  .p-dropdown-item.is-active {
    background: var(--p-accent-soft);
    color: var(--p-accent);
    font-weight: 600;
  }

  .p-dropdown-item-meta {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  .p-dropdown-tag {
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    text-transform: uppercase;
    opacity: 0.75;
  }
</style>
