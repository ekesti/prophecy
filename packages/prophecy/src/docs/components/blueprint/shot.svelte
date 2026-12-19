<!--
  @component
  `::shot` — a screenshot with crop marks at its corners, its `label` as
  the caption, and `notes` pinned to places in the picture (`at` in
  percent). Without `src` it draws a placeholder of the same `ratio`
  (16:10 by default) that names what belongs there.
-->
<script lang="ts">
  interface ShotNote {
    readonly at: readonly [number, number]
    readonly text: string
    readonly n?: number | string
  }

  interface Props {
    readonly src?: string
    readonly alt?: string
    readonly label?: string
    readonly ratio?: string
    readonly notes?: readonly ShotNote[]
    readonly class?: string
  }

  let {
    src,
    alt = '',
    label,
    ratio = '16:10',
    notes = [],
    class: className = '',
  }: Props = $props()

  const aspect = $derived(ratio.replace(':', ' / '))
</script>

<figure class="p-shot {className}">
  <div class="p-shot-frame" style:aspect-ratio={aspect}>
    {#if src}
      <img {src} alt={alt || label || ''} loading="lazy" decoding="async" />
    {:else}
      <div class="p-shot-empty">
        <span class="p-shot-empty-label">{label ?? 'Screenshot'}</span>
        <span class="p-shot-empty-size">{ratio}</span>
      </div>
    {/if}
    {#each notes as note, index (index)}
      <span
        class="p-shot-note"
        class:is-left={note.at[0] > 62}
        style:left="{note.at[0]}%"
        style:top="{note.at[1]}%"
      >
        <span class="p-shot-pin" aria-hidden="true"></span>
        <span class="p-shot-tag">
          {#if note.n !== undefined}
            <span class="p-shot-n">{note.n}</span>
          {/if}
          {note.text}
        </span>
      </span>
    {/each}
    <span class="p-shot-crop is-tl" aria-hidden="true"></span>
    <span class="p-shot-crop is-tr" aria-hidden="true"></span>
    <span class="p-shot-crop is-bl" aria-hidden="true"></span>
    <span class="p-shot-crop is-br" aria-hidden="true"></span>
  </div>
  {#if src && label}
    <figcaption class="p-shot-caption">{label}</figcaption>
  {/if}
</figure>

<style>
  .p-shot {
    margin: 0;
    min-width: 0;
  }

  .p-shot-frame {
    position: relative;
    margin: 10px;
    border: 1px solid var(--p-border-strong);
    background: var(--p-surface);
  }

  .p-shot-frame img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* The placeholder: a hatched plate that names what goes there. */
  .p-shot-empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-end;
    gap: 0.25rem;
    height: 100%;
    padding: 0.875rem 1rem;
    background:
      repeating-linear-gradient(
        -45deg,
        transparent 0 7px,
        color-mix(in oklab, var(--p-fg) 7%, transparent) 7px 8px
      ),
      var(--p-surface);
  }

  .p-shot-empty-label {
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    font-weight: 500;
  }

  .p-shot-empty-size {
    color: var(--p-fg-subtle);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }

  .p-shot-crop {
    position: absolute;
    width: 12px;
    height: 12px;
    border: 0 solid var(--p-accent);
    pointer-events: none;
  }

  .p-shot-crop.is-tl {
    top: -11px;
    left: -11px;
    border-width: 1px 0 0 1px;
  }

  .p-shot-crop.is-tr {
    top: -11px;
    right: -11px;
    border-width: 1px 1px 0 0;
  }

  .p-shot-crop.is-bl {
    bottom: -11px;
    left: -11px;
    border-width: 0 0 1px 1px;
  }

  .p-shot-crop.is-br {
    right: -11px;
    bottom: -11px;
    border-width: 0 1px 1px 0;
  }

  .p-shot-note {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 6px;
    translate: -5px -50%;
    pointer-events: none;
  }

  .p-shot-note.is-left {
    flex-direction: row-reverse;
    translate: calc(-100% + 5px) -50%;
  }

  .p-shot-pin {
    flex: none;
    width: 10px;
    height: 10px;
    border: 2px solid var(--p-accent);
    border-radius: 50%;
    background: var(--p-bg);
  }

  .p-shot-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 8px 3px 3px;
    border-radius: 4px;
    background: var(--p-ink);
    color: var(--p-paper);
    font-size: 0.75rem;
    font-weight: 500;
    white-space: nowrap;
  }

  .p-shot-n {
    display: inline-grid;
    place-items: center;
    min-width: 16px;
    height: 16px;
    border-radius: 2px;
    background: var(--p-paper);
    color: var(--p-ink);
    font-weight: 600;
  }

  .p-shot-caption {
    margin: 0.25rem 10px 0;
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
  }
</style>
