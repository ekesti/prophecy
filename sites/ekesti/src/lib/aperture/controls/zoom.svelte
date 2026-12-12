<!--
  @component
  The header's key for the step back: the plate whole, with room around it,
  or up at the gate again. Pressed while the plate is stepped back, the
  index included.
-->
<script lang="ts">
  import Maximize2 from '@lucide/svelte/icons/maximize-2'
  import Minimize2 from '@lucide/svelte/icons/minimize-2'

  interface Props {
    back: boolean
    onclick: () => void
  }

  let { back, onclick }: Props = $props()

  const Icon = $derived(back ? Maximize2 : Minimize2)
</script>

<button class="zoom key" type="button" aria-pressed={back} {onclick}>
  <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
  <span class="visually-hidden">Step back</span>
</button>

<style>
  /* A square key, for an icon, as the header's film key. */
  .zoom {
    width: 32px;
    padding: 0;
  }
</style>
