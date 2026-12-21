<script lang="ts">
  import { Areas, frame_in } from '#lib/aperture'
  import Ecology from '#lib/ecology/ecology.svelte'

  import { projects_canvas } from '../canvas'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  const current = $derived(frame_in(data.frames, 'projects'))
  const canvas = $derived(projects_canvas(data.projects))
</script>

<Areas section="projects" {canvas}>
  <Ecology frame={current} />
</Areas>
