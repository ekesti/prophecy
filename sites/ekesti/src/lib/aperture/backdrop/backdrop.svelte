<!--
  @component
  Per-frame glyph-density dithered backdrop for film overview mode (`none` on
  01, misty pine forest on 02, sunset dusk fog on 03) with radial 8×8 Bayer
  dither-level spread transitions rendered in a single WebGL pass.
-->
<script lang="ts" module>
  import type { Scene } from '../frames/frames.ts'
  import dusk from './dusk.webp'
  import forest from './forest.webp'

  /**
   * Each scene's photograph, for the first load to fetch before the plate
   * expands on a frame that shows one.
   */
  export const SCENES: Readonly<Record<Scene, readonly string[]>> = {
    none: [],
    forest: [forest],
    dusk: [dusk],
  }
</script>

<script lang="ts">
  import type { Attachment } from 'svelte/attachments'
  import { prefersReducedMotion } from 'svelte/motion'

  import { GlyphBackdrop } from './renderer.ts'

  interface Props {
    scene: Scene
  }

  let { scene }: Props = $props()

  let renderer = $state.raw<GlyphBackdrop>()

  const mount: Attachment<HTMLCanvasElement> = (canvas) => {
    const live = GlyphBackdrop.create(canvas)
    if (!live) {
      return
    }
    live.load({ forest, dusk })
    renderer = live
    return () => {
      renderer = undefined
      live.destroy()
    }
  }

  $effect(() => {
    renderer?.set_state(scene, prefersReducedMotion.current)
  })
</script>

<canvas class="backdrop" {@attach mount} aria-hidden="true"></canvas>

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
</style>
