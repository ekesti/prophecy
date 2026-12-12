<!--
  @component
  Route boundary for an aperture page. Place inside any `+page.svelte` under
  `(aperture)` to own the page's E area (`children`), K area (`k`), left-E
  cutout (`lead`), and step-back expanded view (`expanded` or `canvas`) via
  Svelte 5 snippets without adding route branches to the aperture shell.
-->
<script lang="ts">
  import { page } from '$app/state'
  import { onDestroy, type Snippet, untrack } from 'svelte'

  import { frame_of } from './frames/projector.ts'
  import {
    type CanvasSpec,
    type ExpandedContext,
    type KContext,
    type LeadContext,
    use_surface,
  } from './surface.svelte.ts'

  interface Props {
    /**
     * Explicit frame section key; defaults to the current route's section.
     */
    section?: string
    /**
     * E area content (the big hole, 164 × 136 plate units).
     */
    children?: Snippet
    /**
     * K area content (paper, 128 × 136 plate units).
     */
    k?: Snippet<[KContext]>
    /**
     * First-E cutout content (left ink letter, 112 × 136 plate units).
     */
    lead?: Snippet<[LeadContext]>
    /**
     * Custom expanded (step-back) view around the plate.
     */
    expanded?: Snippet<[ExpandedContext]>
    /**
     * Declarative preset canvas for the expanded (step-back) view, or
     * `null` for an empty step-back canvas.
     */
    canvas?: CanvasSpec | null
  }

  let { section, children, k, lead, expanded, canvas }: Props = $props()

  const surface = use_surface()
  const owner = Symbol('aperture-areas')

  function resolve_section(): string {
    return section ?? frame_of(page.url)?.section ?? ''
  }

  // Register synchronously so SSR/prerendering renders all regions on pass 1.
  untrack(() => {
    surface.claim(owner, {
      section: resolve_section(),
      k,
      lead,
      expanded,
      canvas,
    })
  })

  // Keep overrides synchronized if reactive props/snippets update on the client.
  $effect(() => {
    surface.claim(owner, {
      section: resolve_section(),
      k,
      lead,
      expanded,
      canvas,
    })
  })

  onDestroy(() => {
    surface.release(owner)
  })
</script>

{@render children?.()}
