<!--
  @component
  Masthead version pill & dropdown selector driven by `[[versions]]`.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import ExternalLink from '@lucide/svelte/icons/external-link'

  import type { DocsVersionLink } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  import { isExternalHref } from './helpers.ts'

  interface Props {
    readonly versions: readonly DocsVersionLink[]
    readonly class?: string
  }

  let { versions, class: className = '' }: Props = $props()

  let open = $state(false)
  let rootEl = $state<HTMLDivElement | undefined>(undefined)

  const active = $derived(
    versions.find((item) => item.current) ?? versions[0],
  )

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

{#if active}
  {#if versions.length === 1}
    <span class="p-version-pill is-static {className}">
      {active.label}
    </span>
  {:else}
    <div class="p-version {className}" bind:this={rootEl}>
      <button
        type="button"
        class="p-version-pill"
        aria-label="{docsStrings.nav.versions()}: {active.label}"
        aria-expanded={open}
        aria-haspopup="menu"
        onclick={toggle}
      >
        <span>{active.label}</span>
        <ChevronDown
          size={12}
          strokeWidth={2.1}
          class="p-version-caret {open ? 'is-open' : ''}"
          aria-hidden="true"
        />
      </button>

      {#if open}
        <ul
          class="p-version-menu"
          role="menu"
          aria-label={docsStrings.nav.versions()}
        >
          {#each versions as item (item.label)}
            {@const external = Boolean(
              item.url && isExternalHref(item.url),
            )}
            <li role="none">
              {#if item.url && !item.current}
                <a
                  href={item.url}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  role="menuitem"
                  class="p-version-item"
                  onclick={close}
                >
                  <span>{item.label}</span>
                  {#if external}
                    <ExternalLink
                      size={12}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  {/if}
                </a>
              {:else}
                <span
                  role="menuitem"
                  class="p-version-item"
                  class:is-current={item.current}
                  aria-current={item.current ? 'true' : undefined}
                >
                  <span>{item.label}</span>
                  {#if item.current}
                    <Check size={13} strokeWidth={2.2} aria-hidden="true" />
                  {/if}
                </span>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
{/if}

<style>
  .p-version {
    position: relative;
  }

  .p-version-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    height: 24px;
    padding: 0 0.5rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-surface);
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.72rem;
    font-weight: 500;
    line-height: 1;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-version-pill.is-static {
    cursor: default;
  }

  button.p-version-pill:hover,
  button.p-version-pill:focus-visible,
  button.p-version-pill[aria-expanded='true'] {
    border-color: var(--p-border-strong);
    background: var(--p-surface-2);
    color: var(--p-fg);
  }

  .p-version-pill :global(.p-version-caret) {
    transition: rotate var(--p-dur) var(--p-ease);
  }

  .p-version-pill :global(.p-version-caret.is-open) {
    rotate: 180deg;
  }

  .p-version-menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 60;
    min-width: 9rem;
    margin: 0;
    padding: 0.3rem;
    list-style: none;
    border: 1px solid var(--p-border-strong);
    border-radius: var(--p-radius-md);
    background: var(--p-bg);
    box-shadow: 0 10px 28px color-mix(in oklab, #000 18%, transparent);
  }

  .p-version-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.4rem 0.55rem;
    border-radius: var(--p-radius-sm);
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.78rem;
    text-decoration: none;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  a.p-version-item:hover,
  a.p-version-item:focus-visible {
    background: var(--p-surface);
    color: var(--p-fg);
  }

  .p-version-item.is-current {
    background: var(--p-accent-soft);
    color: var(--p-accent);
    font-weight: 600;
  }
</style>
