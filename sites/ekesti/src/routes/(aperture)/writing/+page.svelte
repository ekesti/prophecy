<script lang="ts">
  import { Areas, frame_in } from '#lib/aperture/index.ts'
  import Ecology from '#lib/ecology/ecology.svelte'

  import { writing_canvas } from '../canvas.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  const current = $derived(frame_in(data.frames, 'writing'))
  const canvas = $derived(writing_canvas(data.writing))
</script>

<Areas section="writing" {canvas}>
  <Ecology frame={current} />
</Areas>
