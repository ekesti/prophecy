<!--
  @component
  An index of links: numbered rows between hairlines, with no box. Each
  row on hover fills from the left behind its text, and its arrow steps
  out of its corner.
-->
<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import './presets.css'

  type _LinkEntry = string | { label: string; href: string }

  interface _Props {
    label: string
    links: readonly _LinkEntry[]
  }

  let { label, links }: _Props = $props()

  function item_label(entry: _LinkEntry): string {
    return typeof entry === 'string' ? entry : entry.label
  }

  function item_href(entry: _LinkEntry): string | undefined {
    return typeof entry === 'string' ? undefined : entry.href
  }
</script>

<nav class="preset index" aria-label={label || 'Links'}>
  <span class="small">{label}</span>
  <ol>
    {#each links as entry, index (item_label(entry))}
      {@const href = item_href(entry)}
      {@const external = Boolean(href?.startsWith('http'))}
      <li class:placeholder={!href}>
        <svelte:element
          this={href ? 'a' : 'div'}
          class="row"
          {href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noreferrer' : undefined}
        >
          <span class="small tabular"
            >{String(index + 1).padStart(2, '0')}</span
          >
          <span class="link">{item_label(entry)}</span>
          {#if href}
            <span class="arrow">
              <ArrowUpRight
                size="1em"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
          {/if}
        </svelte:element>
      </li>
    {/each}
  </ol>
</nav>

<style>
  .index {
    padding: var(--pad);
    background: color-mix(in oklab, var(--ink) 86%, transparent);
    border-block: 1px solid var(--line);
  }

  ol {
    display: grid;
    grid-auto-rows: 1fr;
    flex: 1;
    min-height: 0;
    margin-inline: -0.45em;
  }

  li {
    position: relative;
    isolation: isolate;
    border-bottom: 1px solid var(--line);
    font-weight: 600;
    transition: color var(--turn);
  }

  li:last-child {
    border-bottom: 0;
  }

  .row {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    gap: 0.6em;
    padding: 0 0.45em;
    color: inherit;
    text-decoration: none;
  }

  li::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 0;
    background: var(--paper);
    transform: scaleX(0);
    transform-origin: 0 50%;
    transition: transform var(--turn);
  }

  li:not(.placeholder):is(:hover, :focus-within)::before {
    transform: scaleX(1);
  }

  li:not(.placeholder):is(:hover, :focus-within) {
    color: var(--ink);
  }

  li:not(.placeholder):is(:hover, :focus-within) .small {
    color: inherit;
  }

  li.placeholder {
    color: var(--on-ink-2);
    opacity: 0.65;
  }

  .link {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .arrow {
    display: grid;
    margin-left: auto;
  }

  .arrow :global(svg) {
    transition: translate var(--turn);
  }

  li:hover .arrow :global(svg) {
    translate: 12% -12%;
  }

  @container piece (6.25rem <= height < 9.5rem) and (width >= 16rem) {
    ol:has(li:nth-child(4)) {
      grid-template-columns: repeat(2, 1fr);
      column-gap: 0.5rem;
    }

    ol:has(li:nth-child(4)) li:nth-last-child(2) {
      border-bottom: 0;
    }
  }

  @container piece (height < 6.25rem) and (width >= 12rem) {
    .index {
      padding: 0;
      border: 0;
      background: var(--panel);
      box-shadow: inset 0 0 0 1px var(--line);
    }

    .index > .small,
    li.placeholder,
    li .small {
      display: none;
    }

    ol {
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
      margin-inline: 0;
    }

    li {
      border-bottom: 0;
    }

    li:not(.placeholder):has(~ li:not(.placeholder)) {
      border-right: 1px solid var(--line);
    }

    .row {
      justify-content: center;
      padding: 0 0.35em;
      gap: 0.35em;
      font-size: clamp(0.6875rem, 4cqw, 0.875rem);
    }

    .arrow {
      margin-left: 0;
    }
  }

  @container (width < 6rem) {
    li {
      padding: 0;
      font-size: min(15cqw, 15cqh);
    }

    li .small {
      display: none;
    }
  }

  @container piece (height < 6.25rem) and (width < 23rem) {
    ol:has(li:nth-child(4):not(.placeholder)) .arrow {
      display: none;
    }
  }
</style>
