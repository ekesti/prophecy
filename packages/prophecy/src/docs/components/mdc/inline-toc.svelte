<!--
  @component
  Author-embeddable `::inline-toc` MDC component. Reads the active page's
  `toc` from Svelte context (via `setTocContext`) or accepts an explicit
  `items` override, and renders `<DocsToc variant="inline" />`.
-->
<script lang="ts">
  import type { TocItem } from '#src/docs/markdown'
  import DocsToc from '#src/docs/shell/docs-toc.svelte'

  import { getTocContext } from '../toc-context'

  export interface Props {
    readonly items?: readonly TocItem[]
    readonly depth?: number | string
    readonly class?: string
  }

  let { items, depth, class: className = '' }: Props = $props()

  const tocContext = getTocContext()

  function parse_max_depth(value: number | string | undefined): number {
    if (value === undefined) return 6
    const num = typeof value === 'number' ? value : Number(value)

    if (!Number.isFinite(num)) return 6
    return Math.min(6, Math.max(1, Math.trunc(num)))
  }

  function filter_item(item: TocItem, maxDepth: number): TocItem {
    const children = item.children?.length
      ? filter_by_depth(item.children, maxDepth)
      : []

    return children.length > 0
      ? { id: item.id, text: item.text, depth: item.depth, children }
      : { id: item.id, text: item.text, depth: item.depth }
  }

  function filter_by_depth(
    list: readonly TocItem[],
    maxDepth: number,
  ): TocItem[] {
    return list
      .filter((item) => item.depth <= maxDepth)
      .map((item) => filter_item(item, maxDepth))
  }

  const maxDepth = $derived(parse_max_depth(depth))
  const resolvedItems = $derived(
    filter_by_depth(items ?? tocContext?.items ?? [], maxDepth),
  )
</script>

{#if resolvedItems.length > 0}
  <div class="p-inline-toc-wrap {className}">
    <DocsToc items={resolvedItems} variant="inline" class="p-inline-toc" />
  </div>
{/if}

<style>
  .p-inline-toc-wrap {
    margin-block: 1.5rem;
  }

  .p-inline-toc-wrap :global(.p-inline-toc) {
    margin-bottom: 0;
    padding-inline: 0.875rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-surface);
  }

  .p-inline-toc-wrap :global(.p-inline-toc .p-toc-inline-summary) {
    padding-block: 0.625rem;
  }
</style>
