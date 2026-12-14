<!--
  @component
  Structured API parameter / configuration field row designed for TOML block
  props (`name`, `type`, `required`, `default`, `deprecated`) and prose docs.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { toBool } from '../context.ts'
  import Badge from './badge.svelte'

  interface Props {
    readonly name: string
    readonly type?: string
    readonly required?: boolean | string
    readonly default?: string
    readonly deprecated?: boolean | string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    name,
    type,
    required,
    default: defaultValue,
    deprecated,
    class: className = '',
    children,
  }: Props = $props()

  const isRequired = $derived(toBool(required, false))
  const isDeprecated = $derived(toBool(deprecated, false))
</script>

<section
  class="p-param {className}"
  class:is-deprecated={isDeprecated}
  aria-label={name}
>
  <header class="p-param-head">
    <code class="p-param-name">{name}</code>
    {#if type}
      <code class="p-param-type">{type}</code>
    {/if}
    {#if isRequired}
      <Badge variant="accent" label="required" />
    {/if}
    {#if isDeprecated}
      <Badge variant="warning" label="deprecated" />
    {/if}
    {#if defaultValue !== undefined}
      <span class="p-param-default">
        <span class="p-param-eq" aria-hidden="true">=</span>
        <code>{defaultValue}</code>
      </span>
    {/if}
  </header>
  {#if children}
    <div class="p-param-body">
      {@render children()}
    </div>
  {/if}
</section>

<style>
  .p-param {
    margin: 0;
    padding: 0.9375rem 0;
    border-top: 1px solid var(--p-border);
  }

  .p-param:last-of-type {
    border-bottom: 1px solid var(--p-border);
  }

  .p-param-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem 0.55rem;
  }

  .p-param-name {
    padding: 0;
    background: transparent;
    box-shadow: none;
    font-family: var(--p-font-mono);
    font-size: 0.9375rem;
    font-weight: 650;
    color: var(--p-fg);
  }

  .p-param.is-deprecated .p-param-name {
    text-decoration: line-through;
    color: var(--p-fg-muted);
  }

  .p-param-type {
    padding: 0.08rem 0.4rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-xs);
    background: var(--p-surface);
    box-shadow: none;
    font-family: var(--p-font-mono);
    font-size: var(--p-text-xs);
    color: var(--p-fg-muted);
  }

  .p-param-default {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-family: var(--p-font-mono);
    font-size: var(--p-text-xs);
    color: var(--p-fg-subtle);
  }

  .p-param-default code {
    padding: 0.06rem 0.35rem;
    border-radius: var(--p-radius-xs);
    background: var(--p-surface);
    box-shadow: inset 0 0 0 1px var(--p-border);
    font-size: inherit;
    color: var(--p-fg-muted);
  }

  .p-param-body {
    margin-top: 0.5rem;
    font-size: 0.9375rem;
    line-height: 1.6;
    color: var(--p-fg-muted);
  }

  .p-param-body :global(> :first-child) {
    margin-top: 0;
  }

  .p-param-body :global(> :last-child) {
    margin-bottom: 0;
  }
</style>
