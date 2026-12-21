<!--
  @component
  `::directory` — a ruled grid of short items from TOML
  `items = [{ title, text, icon, to, tag }]`: each a term with an icon and
  a line of detail, linking on when it has `to`.
-->
<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity'

  import { linkAttrs } from '#src/docs/shell/helpers'

  import Icon from '../icon.svelte'
  import {
    getCachedLandingIcon,
    hasLandingIcon,
    loadLandingIcon,
  } from './icons'
  import type { LandingIcon } from './icons'
  import type { DirectoryItem } from './types'

  export interface Props {
    readonly items?: readonly DirectoryItem[]
    readonly cols?: 2 | 3 | '2' | '3'
    readonly class?: string
  }

  let { items = [], cols = 3, class: className = '' }: Props = $props()

  const columns = $derived(Number(cols) === 2 ? 2 : 3)
  const loadedIcons = new SvelteMap<string, LandingIcon>()

  function resolve_glyph(
    name: string | undefined,
  ): LandingIcon | undefined {
    if (!name) return undefined
    return loadedIcons.get(name) ?? getCachedLandingIcon(name)
  }

  $effect(() => {
    const missing = items
      .map((item) => item.icon)
      .filter(
        (name): name is string =>
          hasLandingIcon(name) && !resolve_glyph(name),
      )

    if (missing.length === 0) return
    let cancelled = false

    for (const name of new Set(missing)) {
      void loadLandingIcon(name).then((icon) => {
        if (!cancelled && icon) loadedIcons.set(name, icon)
      })
    }
    return () => {
      cancelled = true
    }
  })
</script>

{#snippet body(item: DirectoryItem)}
  {@const Glyph = resolve_glyph(item.icon)}
  <span class="p-directory-head">
    {#if hasLandingIcon(item.icon)}
      <span class="p-directory-glyph-slot" aria-hidden="true">
        {#if Glyph}
          <Glyph
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            class="p-directory-glyph"
          />
        {/if}
      </span>
    {/if}
    <span class="p-directory-title">{item.title}</span>
    {#if item.tag}
      <span class="p-directory-tag">{item.tag}</span>
    {/if}
    {#if item.to}
      <Icon
        name={linkAttrs(item.to).target ? 'external' : 'arrow-right'}
        size={14}
      />
    {/if}
  </span>
  {#if item.text}
    <span class="p-directory-text">{item.text}</span>
  {/if}
{/snippet}

<nav class="p-directory {className}" style:--cols={columns}>
  {#each items as item (item.title)}
    {#if item.to}
      <a {...linkAttrs(item.to)} class="p-directory-item">
        {@render body(item)}
      </a>
    {:else}
      <div class="p-directory-item">{@render body(item)}</div>
    {/if}
  {/each}
</nav>

<style>
  /* A ruled table of cells: the hairlines are the grid's own gaps. */
  .p-directory {
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    gap: 1px;
    overflow: hidden;
    border: 1px solid var(--p-border);
    border-radius: 10px;
    background: var(--p-border);
  }

  .p-directory-item {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding: 1.25rem 1.375rem 1.5rem;
    background: var(--p-bg);
    color: var(--p-fg);
    text-decoration: none;
    transition: background-color var(--p-dur) var(--p-ease);
  }

  a.p-directory-item:hover,
  a.p-directory-item:focus-visible {
    background: var(--p-surface);
  }

  .p-directory-item:focus-visible {
    outline-offset: -2px;
  }

  .p-directory-head {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .p-directory-title {
    font-size: 0.9375rem;
    font-weight: 600;
    letter-spacing: -0.015em;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-directory-tag {
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
  }

  .p-directory-glyph-slot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 16px;
    height: 16px;
  }

  .p-directory-head :global(.p-directory-glyph) {
    flex: none;
    color: var(--p-fg-muted);
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-directory-item:hover :global(.p-directory-glyph),
  .p-directory-item:focus-visible :global(.p-directory-glyph) {
    color: var(--p-accent);
  }

  .p-directory-head :global(.p-icon) {
    margin-left: auto;
    color: var(--p-fg-subtle);
    transition:
      translate var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-directory-text {
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    line-height: 1.55;
    text-wrap: pretty;
  }

  .p-directory-item:hover .p-directory-title,
  .p-directory-item:focus-visible .p-directory-title,
  .p-directory-item:hover :global(.p-icon),
  .p-directory-item:focus-visible :global(.p-icon) {
    color: var(--p-accent);
  }

  .p-directory-item:hover :global(.p-icon),
  .p-directory-item:focus-visible :global(.p-icon) {
    translate: 2px 0;
  }

  @container article (width < 52rem) {
    .p-directory {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @container article (width < 30rem) {
    .p-directory {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
