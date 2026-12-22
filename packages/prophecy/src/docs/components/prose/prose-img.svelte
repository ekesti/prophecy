<!--
  @component
  Comark `img` override: lazy-loaded responsive image with optional
  `<figcaption>` when `title` is set and a zero-dependency native
  `<dialog>` click-to-zoom lightbox (opt out via `data-no-zoom`).
-->
<script lang="ts">
  import { getContext } from 'svelte'

  import {
    createFocusRestorer,
    lockBodyScroll,
  } from '../../../ui/focus-trap'
  import type { FocusableElement } from '../../../ui/focus-trap'
  import { docsStrings } from '../../strings'
  import { toBool } from '../context'

  const IMAGE_ZOOM_KEY = Symbol.for('prophecy:image-zoom')

  export interface Props {
    readonly 'src'?: string
    readonly 'alt'?: string
    readonly 'title'?: string
    readonly 'width'?: number | string
    readonly 'height'?: number | string
    readonly 'loading'?: 'lazy' | 'eager'
    readonly 'decoding'?: 'async' | 'sync' | 'auto'
    readonly 'class'?: string
    readonly 'data-no-zoom'?: boolean | string
    readonly [key: string]: unknown
  }

  let {
    src,
    alt = '',
    title,
    width,
    height,
    loading = 'lazy',
    decoding = 'async',
    'class': className = '',
    'data-no-zoom': noZoom,
    ...rest
  }: Props = $props()

  let dialogEl = $state<HTMLDialogElement | undefined>(undefined)
  let triggerEl = $state<HTMLButtonElement | undefined>(undefined)
  let mediaEl = $state<HTMLImageElement | undefined>(undefined)

  const focusRestorer = createFocusRestorer()
  let releaseScroll: (() => void) | undefined

  const zoomContext = getContext<(() => boolean) | boolean | undefined>(
    IMAGE_ZOOM_KEY,
  )
  const contextEnabled = $derived(
    typeof zoomContext === 'function'
      ? zoomContext()
      : (zoomContext ?? true),
  )
  const zoomable = $derived(
    Boolean(src) && contextEnabled && !toBool(noZoom),
  )
  const caption = $derived(title?.trim() ?? '')
  const zoomLabel = $derived.by(() => {
    const label = alt || caption

    return label
      ? docsStrings.page.zoomImageAlt({ alt: label })
      : docsStrings.page.zoomImage()
  })
  const dialogLabel = $derived(
    alt || caption || docsStrings.page.expandedImage(),
  )

  function can_open_zoom(): boolean {
    if (!zoomable || !dialogEl || dialogEl.open) return false
    return !triggerEl?.closest('[data-image-zoom="off"]')
  }

  function unlock_scroll(): void {
    releaseScroll?.()
    releaseScroll = undefined
  }

  function open_zoom(): void {
    if (!can_open_zoom()) return
    focusRestorer.capture(
      triggerEl as unknown as FocusableElement | undefined,
    )
    releaseScroll = lockBodyScroll()
    dialogEl?.showModal()
  }

  function close_zoom(): void {
    if (dialogEl?.open) dialogEl.close()
  }

  function handle_dialog_close(): void {
    unlock_scroll()
    focusRestorer.restore()
  }

  function handle_dialog_click(event: MouseEvent): void {
    if (event.target === dialogEl || event.target === mediaEl) close_zoom()
  }

  $effect(() => () => unlock_scroll())
</script>

{#snippet image_el()}
  <img
    {src}
    {alt}
    title={caption || undefined}
    {width}
    {height}
    {loading}
    {decoding}
    class="p-img {className}"
    {...rest}
  />
{/snippet}

{#snippet image_control()}
  {#if zoomable}
    <button
      bind:this={triggerEl}
      type="button"
      class="p-img-trigger"
      aria-label={zoomLabel}
      onclick={open_zoom}
    >
      {@render image_el()}
    </button>
  {:else}
    {@render image_el()}
  {/if}
{/snippet}

{#if caption}
  <figure class="p-img-figure">
    {@render image_control()}
    <figcaption class="p-img-caption">{caption}</figcaption>
  </figure>
{:else}
  {@render image_control()}
{/if}

{#if zoomable}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <dialog
    bind:this={dialogEl}
    class="p-img-dialog"
    aria-label={dialogLabel}
    onclose={handle_dialog_close}
    onclick={handle_dialog_click}
  >
    <div class="p-img-dialog-frame">
      <button
        type="button"
        class="p-img-dialog-close"
        aria-label={docsStrings.page.closeZoom()}
        onclick={close_zoom}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
      <div class="p-img-dialog-stage">
        <img bind:this={mediaEl} {src} {alt} class="p-img-dialog-media" />
      </div>
      {#if caption}
        <p class="p-img-dialog-caption">{caption}</p>
      {/if}
    </div>
  </dialog>
{/if}

<style>
  .p-img {
    display: block;
    max-width: 100%;
    height: auto;
    border-radius: var(--p-radius-sm);
  }

  .p-img-figure {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    margin: 1.5rem 0;
  }

  .p-img-caption {
    font-size: var(--p-text-xs);
    color: var(--p-fg-muted);
    text-align: center;
    line-height: 1.5;
  }

  .p-img-trigger {
    display: inline-block;
    max-width: 100%;
    padding: 0;
    border: 0;
    border-radius: var(--p-radius-sm);
    background: transparent;
    cursor: zoom-in;
    line-height: 0;
  }

  .p-img-trigger:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: 2px;
  }

  :global([data-image-zoom='off']) .p-img-trigger {
    cursor: default;
  }

  .p-img-dialog {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100dvh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--p-fg);
    overflow: hidden;
  }

  .p-img-dialog::backdrop {
    background: var(--p-scrim);
    backdrop-filter: blur(4px);
  }

  .p-img-dialog[open] {
    display: grid;
    place-items: center;
    cursor: zoom-out;
  }

  .p-img-dialog-frame {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    max-width: min(92vw, 1280px);
    max-height: 90dvh;
    padding: 1rem;
    cursor: default;
  }

  .p-img-dialog-close {
    position: fixed;
    top: 1rem;
    right: 1rem;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-bg);
    color: var(--p-fg);
    box-shadow: var(--p-elevation);
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-img-dialog-close:hover,
  .p-img-dialog-close:focus-visible {
    background: var(--p-surface-2);
  }

  @media (pointer: coarse) {
    .p-img-dialog-close {
      position: relative;
    }

    .p-img-dialog-close::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
  }

  .p-img-dialog-stage {
    line-height: 0;
  }

  .p-img-dialog-media {
    display: block;
    max-width: min(90vw, 1240px);
    max-height: 82dvh;
    width: auto;
    height: auto;
    border-radius: var(--p-radius-md);
    box-shadow: var(--p-elevation);
    object-fit: contain;
    cursor: zoom-out;
  }

  .p-img-dialog-caption {
    margin: 0;
    padding: 0.35rem 0.75rem;
    border-radius: var(--p-radius-xs);
    background: var(--p-bg);
    color: var(--p-fg-muted);
    font-size: var(--p-text-xs);
    text-align: center;
    box-shadow: var(--p-elevation);
  }
</style>
