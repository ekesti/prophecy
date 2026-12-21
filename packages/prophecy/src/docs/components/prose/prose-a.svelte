<!--
  @component
  Comark `a` override: crisp subtle accent underline with a tiny external
  north-east arrow indicator when `target="_blank"`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import Icon from '../icon.svelte'

  export interface Props {
    readonly href?: string
    readonly target?: string
    readonly rel?: string
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let {
    href,
    target,
    rel,
    class: className = '',
    children,
    ...rest
  }: Props = $props()

  const isExternal = $derived(target === '_blank')
  const resolvedRel = $derived(
    rel ?? (isExternal ? 'noopener noreferrer' : undefined),
  )
</script>

<a
  {href}
  {target}
  rel={resolvedRel}
  class="p-link {className}"
  class:is-external={isExternal}
  {...rest}
>
  {@render children?.()}{#if isExternal}<Icon
      name="external"
      size={12}
      class="p-link-ext"
    />{/if}
</a>

<style>
  .p-link {
    color: var(--p-accent);
    font-weight: 500;
    text-decoration: underline;
    text-decoration-color: color-mix(
      in oklab,
      var(--p-accent) 44%,
      transparent
    );
    text-decoration-thickness: 1px;
    text-underline-offset: 0.22em;
    transition:
      color var(--p-dur) var(--p-ease),
      text-decoration-color var(--p-dur) var(--p-ease);
  }

  .p-link:hover,
  .p-link:focus-visible {
    color: var(--p-accent);
    text-decoration-color: var(--p-accent);
  }

  .p-link :global(.p-link-ext) {
    margin-left: 0.18em;
    vertical-align: -0.05em;
    color: var(--p-fg-muted);
    transition:
      translate var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-link:hover :global(.p-link-ext) {
    translate: 1px -1px;
    color: var(--p-accent);
  }
</style>
