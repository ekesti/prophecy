<script lang="ts">
  import type { ClassValue } from 'svelte/elements'

  import { LEAD, PLATE } from './mark.ts'

  interface Props {
    /**
     * Accessible name; pass an empty string when the logo is decorative.
     */
    label?: string
    class?: ClassValue
  }

  let { label = 'Ekesti', class: classes }: Props = $props()
</script>

<!--
  The Ekesti mark from its source vector: an ink plate with a chamfered
  corner, the E knocked out and the K cut as a swallowtail notch.
-->
<svg
  class={classes}
  viewBox="0 0 {PLATE.lead} {PLATE.height}"
  role={label ? 'img' : undefined}
  aria-label={label || undefined}
  aria-hidden={label ? undefined : 'true'}
>
  <path fill="currentColor" fill-rule="evenodd" d={LEAD} />
</svg>
