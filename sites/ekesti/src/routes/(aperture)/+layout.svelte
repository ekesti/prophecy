<script lang="ts">
  import '@fontsource-variable/archivo/standard.css'
  import './showcase.css'
  import { onNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { SeoHead } from '@ekesti/prophecy/ui'

  import {
    Aperture,
    type Frame,
    frame_of,
    project,
  } from '#lib/aperture/index.ts'
  import Ecology from '#lib/ecology/ecology.svelte'
  import { provide_observations } from '#lib/ecology/observer.ts'
  import { type Scene, link, original } from '#lib/postcard/design.ts'

  import type { LayoutProps } from './$types'

  const SCENE_FOR_SECTION: Readonly<Record<string, Scene>> = {
    '': 'outpost',
    'projects': 'vault',
    'writing': 'relay',
  }

  let { data, children }: LayoutProps = $props()

  provide_observations(() => data.observations)

  let aperture = $state<ReturnType<typeof Aperture>>()
  const frames: readonly Frame[] = $derived(
    data.frames.map((item) => ({ ...item, still: Ecology })),
  )
  const frame = $derived(frame_of(frames, page.url) ?? frames[0])
  const title = $derived(
    frame.section === ''
      ? data.siteTitle
      : `${frame.name} · ${data.siteTitle}`,
  )
  const origin = $derived(page.url.origin)
  const canonical = $derived(new URL(page.url.pathname, origin).href)
  const ogImage = $derived.by(() => {
    const scene = SCENE_FOR_SECTION[frame.section] ?? 'outpost'
    const design =
      frame.section === ''
        ? { ...original, scene }
        : {
            ...original,
            scene,
            title: frame.name,
            caption: frame.lead,
          }
    return new URL(link(design, '/postcard/image.png'), origin).href
  })
  const ogImageAlt = $derived(`${frame.name} — ${frame.lead}`)

  function buildJsonLd(
    current: Frame,
    siteTitle: string,
    siteOrigin: string,
    pageUrl: string,
    locale: string,
  ): Record<string, unknown> {
    if (current.section === '') {
      return {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            'name': 'Ekesti Labs',
            'url': siteOrigin,
            'sameAs': ['https://github.com/ekesti'],
          },
          {
            '@type': 'WebSite',
            'name': siteTitle,
            'url': siteOrigin,
            'description': current.lead,
            'inLanguage': locale,
          },
        ],
      }
    }
    if (current.section === 'projects') {
      return {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        'name': `${current.name} · ${siteTitle}`,
        'description': current.lead,
        'url': pageUrl,
        'inLanguage': locale,
        'mainEntity': {
          '@type': 'ItemList',
          'itemListElement': current.items.map((item, index) => ({
            '@type': 'ListItem',
            'position': index + 1,
            'name': item.name,
            ...(item.detail ? { description: item.detail } : {}),
            ...(item.href
              ? { url: new URL(item.href, siteOrigin).href }
              : {}),
          })),
        },
      }
    }
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      'name': `${current.name} · ${siteTitle}`,
      'description': current.lead,
      'url': pageUrl,
      'inLanguage': locale,
    }
  }

  const jsonLd = $derived(
    buildJsonLd(frame, data.siteTitle, origin, canonical, data.locale),
  )

  onNavigate((navigation) => project(frames, navigation, aperture?.gate))
</script>

<SeoHead
  {title}
  description={frame.lead}
  {canonical}
  generator="Prophecy"
  themeColor="#171614"
  colorScheme="dark"
  openGraph={{
    type: 'website',
    title,
    description: frame.lead,
    url: canonical,
    siteName: data.siteTitle,
    locale: data.locale,
    image: ogImage,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: ogImageAlt,
  }}
  twitter={{
    card: 'summary_large_image',
    title,
    description: frame.lead,
    image: ogImage,
    imageAlt: ogImageAlt,
  }}
  {jsonLd}
/>

<Aperture bind:this={aperture} {frame} {frames} leaders={data.leaders}>
  {@render children()}
</Aperture>
