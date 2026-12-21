<!--
  @component
  Structured API parameter / configuration field row designed for TOML block
  props (`name`, `type`, `required`, `default`, `deprecated`) and prose docs.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { docsStrings } from '#src/docs/strings'

  import { toBool } from '../context'
  import Badge from './badge.svelte'

  export interface Props {
    readonly name: string
    readonly type?: string
    readonly lang?: string
    readonly typeCode?: Snippet
    readonly required?: boolean | string
    readonly default?: unknown
    readonly deprecated?: boolean | string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    name,
    type,
    typeCode,
    required,
    default: defaultValue,
    deprecated,
    class: className = '',
    children,
  }: Props = $props()

  const isRequired = $derived(toBool(required, false))
  const isDeprecated = $derived(toBool(deprecated, false))
  const literal = $derived(
    typeof defaultValue === 'string'
      ? defaultValue.trim()
      : JSON.stringify(defaultValue),
  )
</script>

<section
  class="p-param {className}"
  class:is-deprecated={isDeprecated}
  aria-label={name}
>
  <header class="p-param-head">
    <code class="p-param-name">{name}</code>
    {#if isRequired}
      <Badge variant="accent" label={docsStrings.field.required()} />
    {/if}
    {#if isDeprecated}
      <Badge variant="warning" label={docsStrings.field.deprecated()} />
    {/if}
  </header>
  {#if type || literal}
    <div class="p-param-signature">
      {#if type}
        <code class="p-param-type"
          >{#if typeCode}{@render typeCode()}{:else}{type}{/if}</code
        >
      {/if}
      {#if literal}
        <span class="p-param-default">
          <span class:p-sr-only={type}
            >{docsStrings.field.defaultValue()}</span
          >
          {#if type}<span aria-hidden="true">=</span>{/if}
          <code>{literal}</code>
        </span>
      {/if}
    </div>
  {/if}
  {#if children}
    <div class="p-param-body">{@render children()}</div>
  {/if}
</section>

<style>
  .p-param {
    margin: 0;
    padding: 1.125rem 0;
    border-top: 1px solid var(--p-border);
  }

  .p-param:not(:has(+ .p-param)) {
    border-bottom: 1px solid var(--p-border);
  }

  .p-param-head,
  .p-param-signature {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem 0.55rem;
  }

  .p-param-name {
    min-width: 0;
    padding: 0;
    background: transparent;
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.4;
    color: var(--p-fg);
    overflow-wrap: anywhere;
  }

  .p-param.is-deprecated .p-param-name {
    text-decoration: line-through;
    color: var(--p-fg-muted);
  }

  .p-param-signature {
    margin-top: 0.5rem;
    align-items: baseline;
    font-size: 0.84375rem;
    line-height: 1.55;
    color: var(--p-fg-muted);
  }

  .p-param-signature code {
    padding: 0.05rem 0.3rem;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
    white-space: pre-wrap;
  }

  .p-param-default {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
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
