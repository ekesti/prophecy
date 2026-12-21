<!--
  @component
  Minimal crisp inline stroke SVGs shared by docs prose & MDC components.
  Self-contained with zero external icon runtime overhead.
-->
<script lang="ts">
  export type IconName =
    | 'copy'
    | 'check'
    | 'external'
    | 'chevron'
    | 'arrow-right'
    | 'note'
    | 'info'
    | 'tip'
    | 'important'
    | 'warning'
    | 'caution'
    | 'danger'
    | 'folder'
    | 'file'
    | 'diagram'
    | 'code'

  export interface Props {
    readonly name: IconName
    readonly size?: number
    readonly class?: string
  }

  let { name, size = 15, class: className = '' }: Props = $props()
</script>

<svg
  class="p-icon {className}"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.9"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'copy'}
    <rect width="13" height="13" x="9" y="9" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  {:else if name === 'check'}
    <path d="M20 6 9 17l-5-5" />
  {:else if name === 'external'}
    <path d="M7 17 17 7" />
    <path d="M8 7h9v9" />
  {:else if name === 'chevron'}
    <path d="m9 6 6 6-6 6" />
  {:else if name === 'arrow-right'}
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  {:else if name === 'note' || name === 'info'}
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  {:else if name === 'tip'}
    <path d="M9 18h6" />
    <path d="M10 21h4" />
    <path
      d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.3 1.4 1.5 2.4h4.6c.2-1 .8-1.8 1.5-2.4A6 6 0 0 0 12 3Z"
    />
  {:else if name === 'important'}
    <path
      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"
    />
    <path d="M12 7v4" />
    <path d="M12 14h.01" />
  {:else if name === 'warning'}
    <path
      d="M10.3 3.9 1.8 18.2A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"
    />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  {:else if name === 'caution' || name === 'danger'}
    <polygon
      points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"
    />
    <path d="M12 8v4" />
    <path d="M12 16h.01" />
  {:else if name === 'folder'}
    <path
      d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.2l1.8 2H19.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5Z"
    />
  {:else if name === 'file'}
    <path
      d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2Z"
    />
    <path d="M14 2v6h6" />
  {:else if name === 'diagram'}
    <rect x="3" y="4" width="7" height="5" rx="1" />
    <rect x="14" y="15" width="7" height="5" rx="1" />
    <path d="M10 6.5h4a2 2 0 0 1 2 2V15" />
  {:else if name === 'code'}
    <path d="m16 18 6-6-6-6" />
    <path d="m8 6-6 6 6 6" />
  {/if}
</svg>

<style>
  .p-icon {
    display: inline-block;
    flex: none;
    vertical-align: middle;
  }
</style>
