<!--
  @component
  Per-frame glyph-density dithered backdrop for film overview mode (`none` on
  01, misty pine forest on 02, sunset dusk fog on 03) with radial 8×8 Bayer
  dither-level spread transitions rendered in a single WebGL pass.
-->
<script lang="ts">
  import type { Attachment } from 'svelte/attachments'
  import { prefersReducedMotion } from 'svelte/motion'

  import type { Scene } from '../frames/frames.ts'
  import { desktop_effects } from '../motion/effects.ts'
  import type { GlyphBackdrop } from './renderer.ts'
  import { PHOTOS, PRINTS } from './scenes.ts'

  interface Props {
    scene: Scene
  }

  let { scene }: Props = $props()

  let renderer = $state.raw<GlyphBackdrop>()
  let fallback = $state(false)

  const mount: Attachment<HTMLCanvasElement> = (canvas) => {
    let gone = false
    void import('./renderer.ts').then(({ GlyphBackdrop }) => {
      if (gone) {
        return
      }
      const live = GlyphBackdrop.create(canvas)
      if (!live) {
        fallback = true
        return
      }
      live.load(PHOTOS)
      renderer = live
    })
    return () => {
      gone = true
      renderer?.destroy()
      renderer = undefined
    }
  }

  $effect(() => {
    renderer?.set_state(scene, prefersReducedMotion.current)
  })
</script>

{#if desktop_effects.current && !fallback}
  <canvas class="backdrop" {@attach mount} aria-hidden="true"></canvas>
{:else if scene !== 'none'}
  <div
    class="backdrop"
    style:background-image={`url("${PRINTS[scene]}")`}
    aria-hidden="true"
  ></div>
{/if}

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    background: center / cover no-repeat;
    opacity: 0.68;
    pointer-events: none;
  }
</style>
