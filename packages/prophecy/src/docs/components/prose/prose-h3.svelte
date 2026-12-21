<script lang="ts">
  import type { Snippet } from 'svelte'

  import ProseHeading from './prose-heading.svelte'

  export interface Props {
    readonly id?: string
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let { children, ...props }: Props = $props()
</script>

<ProseHeading level={3} {...props}>
  {@render children?.()}
</ProseHeading>
