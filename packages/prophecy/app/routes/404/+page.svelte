<script lang="ts">
  import { page } from '$app/state'
  import type { NavSection } from '@ekesti/prophecy'
  import { ErrorPage, getDocsShellState } from '@ekesti/prophecy/docs'
  import { SeoHead } from '@ekesti/prophecy/ui'

  const shell = getDocsShellState()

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
  const pathname = $derived(
    page.url.pathname === '/404' || page.url.pathname === '/404.html'
      ? undefined
      : page.url.pathname,
  )
  const pageTitle = $derived(siteTitle ? `404 · ${siteTitle}` : '404')
</script>

<SeoHead title={pageTitle} robots="noindex, nofollow" />

<ErrorPage
  status={404}
  {pathname}
  {homeHref}
  {nav}
  onSearch={shell ? () => shell.openSearch() : undefined}
/>
