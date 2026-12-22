<!--
  @component
  Masthead version pill & dropdown selector driven by `[[versions]]`.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import ExternalLink from '@lucide/svelte/icons/external-link'

  import { Dropdown } from '../../ui'
  import type { DocsVersionLink } from '../nav'
  import { docsStrings } from '../strings'
  import { isExternalHref } from './helpers'

  export interface Props {
    readonly versions: readonly DocsVersionLink[]
    readonly placement?: 'bottom' | 'top'
    readonly align?: 'start' | 'end'
    readonly class?: string
  }

  let {
    versions,
    placement = 'bottom',
    align = 'end',
    class: className = '',
  }: Props = $props()

  const active = $derived(
    versions.find((item) => item.current) ?? versions[0],
  )
</script>

{#if active}
  {#if versions.length === 1}
    <span class="p-version-pill is-static {className}">
      {active.label}
    </span>
  {:else}
    <Dropdown
      label={`${docsStrings.nav.versions()}: ${active.label}`}
      menuLabel={docsStrings.nav.versions()}
      {placement}
      {align}
      chevronSize={12}
      class={className}
      triggerClass="p-key p-version-pill"
      menuClass="p-version-menu"
    >
      {#snippet trigger()}
        <span>{active.label}</span>
      {/snippet}

      {#snippet menu({ close })}
        {#each versions as item (item.label)}
          {@const external = Boolean(item.url && isExternalHref(item.url))}
          <li role="none">
            {#if item.url}
              <a
                href={item.url}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                role="menuitem"
                class="p-version-item"
                class:is-current={item.current}
                aria-current={item.current ? 'page' : undefined}
                onclick={close}
              >
                <span class="p-version-label">{item.label}</span>
                <span class="p-version-icon" aria-hidden="true">
                  {#if item.current}
                    <Check size={13} strokeWidth={2.2} />
                  {:else if external}
                    <ExternalLink size={12} strokeWidth={2} />
                  {/if}
                </span>
              </a>
            {:else}
              <span
                role="menuitemradio"
                aria-checked={item.current ? 'true' : 'false'}
                aria-disabled="true"
                tabindex="-1"
                class="p-version-item"
                class:is-current={item.current}
              >
                <span class="p-version-label">{item.label}</span>
                <span class="p-version-icon" aria-hidden="true">
                  {#if item.current}
                    <Check size={13} strokeWidth={2.2} />
                  {/if}
                </span>
              </span>
            {/if}
          </li>
        {/each}
      {/snippet}
    </Dropdown>
  {/if}
{/if}

<style>
  :global(.p-version-pill),
  .p-version-pill.is-static {
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 0.3rem;
    height: var(--p-key-h);
    padding-inline: 0.5625rem;
    border-radius: var(--p-key-radius);
    font-family: inherit;
    font-size: 0.78125rem;
    font-weight: 550;
    line-height: 1;
    white-space: nowrap;
  }

  .p-version-pill.is-static {
    background: var(--p-key-bg);
    box-shadow: inset 0 0 0 1px var(--p-key-ring);
    color: var(--p-key-fg);
    cursor: default;
  }

  :global(.p-version-menu) {
    width: max-content;
    min-width: max(100%, 10rem);
    max-width: min(22rem, calc(100vw - 1.5rem));
    padding: 0.25rem;
    font-family: var(--p-font-sans);
    background: var(--p-menu-bg);
    color: var(--p-menu-fg, var(--p-fg));
    border: 1px solid var(--p-menu-border);
    border-radius: var(--p-radius-sm);
    box-shadow: var(--p-menu-shadow);
    --p-focus-ring: var(--p-accent);
  }

  .p-version-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 1rem;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 0.625rem;
    border-radius: var(--p-radius-xs);
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.78rem;
    line-height: 1.35;
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-version-label {
    white-space: nowrap;
  }

  .p-version-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1rem;
    height: 1rem;
  }

  a.p-version-item:hover,
  a.p-version-item:focus-visible {
    background: var(--p-hover);
    color: var(--p-fg);
  }

  a.p-version-item:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: -2px;
  }

  .p-version-item.is-current {
    background: var(--p-accent-soft);
    color: var(--p-accent-text, var(--p-accent));
    font-weight: 600;
  }
</style>
