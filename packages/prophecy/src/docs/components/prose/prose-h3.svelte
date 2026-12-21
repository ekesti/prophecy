<script lang="ts">
  import type { Snippet } from 'svelte'

  import ProseHeading from './prose-heading.svelte'

  interface _Props {
    readonly id?: string
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let { children, ...props }: _Props = $props()
</script>

<ProseHeading level={3} {...props}>
  {@render children?.()}
</ProseHeading>
