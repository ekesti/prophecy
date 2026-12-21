<!--
  @component
  Accessible locale switcher dropdown for multi-locale Prophecy Docs sites.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import Globe from '@lucide/svelte/icons/globe'

  import { docsStrings } from '#src/docs/strings.ts'
  import { Dropdown } from '#src/ui/index.ts'

  import { localeDisplayName } from './helpers.ts'
  import type { DocsLocaleLink } from './helpers.ts'

  interface Props {
    readonly locale: string
    readonly languages: readonly DocsLocaleLink[]
    readonly placement?: 'bottom' | 'top'
    readonly align?: 'start' | 'end'
    readonly class?: string
  }

  let {
    locale,
    languages,
    placement = 'bottom',
    align = 'end',
    class: className = '',
  }: Props = $props()
</script>

{#if languages.length > 1}
  <Dropdown
    label={docsStrings.nav.languages()}
    menuLabel={docsStrings.nav.languages()}
    {align}
    {placement}
    chevronSize={13}
    class={className}
    triggerClass="p-key p-locale-trigger"
    menuClass="p-locale-menu"
  >
    {#snippet trigger()}
      <Globe size={14} strokeWidth={1.9} aria-hidden="true" />
      <span class="p-dropdown-code">{locale.toUpperCase()}</span>
    {/snippet}

    {#snippet menu({ close })}
      {#each languages as item (item.locale)}
        {@const active = item.locale === locale}
        <li role="none">
          <a
            href={item.href}
            data-sveltekit-reload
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
            <span class="p-dropdown-tag">{item.locale}</span>
            <span class="p-dropdown-check" aria-hidden="true">
              {#if active}
                <Check size={13} strokeWidth={2.2} />
              {/if}
            </span>
          </a>
        </li>
      {/each}
    {/snippet}
  </Dropdown>
{/if}

<style>
  :global(.p-locale-trigger) {
    flex: none;
    height: var(--p-key-h);
    padding-inline: 0.625rem;
    gap: 0.375rem;
    font-family: inherit;
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }

  .p-dropdown-code {
    font-family: inherit;
    font-size: 0.78125rem;
    font-weight: 550;
    line-height: 1;
    white-space: nowrap;
  }

  :global(.p-locale-menu) {
    width: max-content;
    min-width: max(100%, 12rem);
    max-width: min(22rem, calc(100vw - 1.5rem));
    padding: 0.375rem;
    font-family: var(--p-font-sans);
    background: var(--p-bg);
    color: var(--p-fg);
    border: 1px solid var(--p-border-strong);
    box-shadow: var(--p-elevation);
    --p-focus-ring: var(--p-accent);
  }

  .p-dropdown-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 1rem;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5625rem 0.75rem;
    border-radius: var(--p-radius-sm);
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    line-height: 1.35;
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-dropdown-item-name {
    white-space: nowrap;
  }

  .p-dropdown-item:hover,
  .p-dropdown-item:focus-visible {
    background: var(--p-surface);
    color: var(--p-fg);
  }

  .p-dropdown-item.is-active {
    background: var(--p-accent-soft);
    color: var(--p-accent-text, var(--p-accent));
    font-weight: 600;
  }

  .p-dropdown-tag {
    justify-self: end;
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    white-space: nowrap;
    opacity: 0.8;
  }

  .p-dropdown-check {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1rem;
    height: 1rem;
  }
</style>
