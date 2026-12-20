<script lang="ts">
  import { page } from '$app/state'
  import type { NavSection } from '@ekesti/prophecy'
  import { ErrorPage, getDocsShellState } from '@ekesti/prophecy/docs'
  import { SeoHead } from '@ekesti/prophecy/ui'

  const shell = getDocsShellState()

  const status = $derived(page.status || 404)
  const message = $derived(page.error?.message)
  const pathname = $derived(page.url.pathname)
  const homeHref = $derived(
    typeof page.data?.homeHref === 'string' ? page.data.homeHref : '/',
  )
  const siteTitle = $derived(
    typeof page.data?.siteTitle === 'string'
      ? page.data.siteTitle
      : undefined,
  )
  const nav = $derived(
    (page.data?.nav as readonly NavSection[] | undefined) ?? [],
  )
  const pageTitle = $derived(
    siteTitle ? `${status} · ${siteTitle}` : `${status}`,
  )
</script>

<SeoHead title={pageTitle} robots="noindex, nofollow" />

<ErrorPage
  {status}
  {message}
  {pathname}
  {homeHref}
  {nav}
  onSearch={shell ? () => shell.openSearch() : undefined}
/>
