<!--
  @component
  Draws a preset, by name, with its props.
-->
<script lang="ts">
  import type { Component } from 'svelte'

  import { PRESETS, type Preset } from './index.ts'

  interface Props {
    of: Preset
  }

  let { of }: Props = $props()

  const shown = $derived.by(() => {
    const { preset, ...props } = of
    // Each name's component takes that name's props, as `Preset` pairs them.
    const Drawn = PRESETS[preset] as unknown as Component<
      Record<string, unknown>
    >
    return { Drawn, props }
  })
</script>

<shown.Drawn {...shown.props} />
