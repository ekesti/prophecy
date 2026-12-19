<!--
  @component
  Reusable, zero-dependency `<svelte:head>` SEO and AI-discovery component
  shared across Prophecy docs sites and custom SvelteKit sites.
-->
<script lang="ts">
  import { jsonLdScriptTag } from './seo-head.ts'
  import type { SeoHeadProps } from './seo-head.ts'

  let {
    title,
    description,
    robots,
    generator,
    themeColor,
    colorScheme,
    canonical,
    alternates,
    markdownHref,
    rssHref,
    icons,
    openGraph,
    twitter,
    article,
    jsonLd,
  }: SeoHeadProps = $props()

  const ldTag = $derived(jsonLdScriptTag(jsonLd))
</script>

<svelte:head>
  <title>{title}</title>

  {#if description}
    <meta name="description" content={description} />
  {/if}
  {#if robots}
    <meta name="robots" content={robots} />
  {/if}
  {#if generator}
    <meta name="generator" content={generator} />
  {/if}
  {#if themeColor}
    <meta name="theme-color" content={themeColor} />
  {/if}
  {#if colorScheme}
    <meta name="color-scheme" content={colorScheme} />
  {/if}

  {#if canonical}
    <link rel="canonical" href={canonical} />
  {/if}
  {#if alternates}
    {#each alternates as alt (`${alt.hreflang}:${alt.href}`)}
      {#if alt.hreflang && alt.href}
        <link rel="alternate" hreflang={alt.hreflang} href={alt.href} />
      {/if}
    {/each}
  {/if}
  {#if markdownHref}
    <link rel="alternate" type="text/markdown" href={markdownHref} />
  {/if}
  {#if rssHref}
    <link
      rel="alternate"
      type="application/rss+xml"
      {title}
      href={rssHref}
    />
  {/if}
  {#if icons}
    {#each icons as icon (`${icon.href}:${icon.media ?? ''}`)}
      {#if icon.href}
        <link
          rel="icon"
          href={icon.href}
          media={icon.media}
          type={icon.type}
        />
      {/if}
    {/each}
  {/if}

  {#if openGraph}
    {#if openGraph.type}
      <meta property="og:type" content={openGraph.type} />
    {/if}
    {#if openGraph.title}
      <meta property="og:title" content={openGraph.title} />
    {/if}
    {#if openGraph.description}
      <meta property="og:description" content={openGraph.description} />
    {/if}
    {#if openGraph.url}
      <meta property="og:url" content={openGraph.url} />
    {/if}
    {#if openGraph.siteName}
      <meta property="og:site_name" content={openGraph.siteName} />
    {/if}
    {#if openGraph.locale}
      <meta property="og:locale" content={openGraph.locale} />
    {/if}
    {#if openGraph.alternateLocales}
      {#each openGraph.alternateLocales as loc (loc)}
        {#if loc}
          <meta property="og:locale:alternate" content={loc} />
        {/if}
      {/each}
    {/if}
    {#if openGraph.image}
      <meta property="og:image" content={openGraph.image} />
      {#if openGraph.imageWidth}
        <meta
          property="og:image:width"
          content={String(openGraph.imageWidth)}
        />
      {/if}
      {#if openGraph.imageHeight}
        <meta
          property="og:image:height"
          content={String(openGraph.imageHeight)}
        />
      {/if}
      {#if openGraph.imageAlt}
        <meta property="og:image:alt" content={openGraph.imageAlt} />
      {/if}
    {/if}
  {/if}

  {#if twitter}
    {#if twitter.card}
      <meta name="twitter:card" content={twitter.card} />
    {/if}
    {#if twitter.title}
      <meta name="twitter:title" content={twitter.title} />
    {/if}
    {#if twitter.description}
      <meta name="twitter:description" content={twitter.description} />
    {/if}
    {#if twitter.image}
      <meta name="twitter:image" content={twitter.image} />
      {#if twitter.imageAlt}
        <meta name="twitter:image:alt" content={twitter.imageAlt} />
      {/if}
    {/if}
    {#if twitter.site}
      <meta name="twitter:site" content={twitter.site} />
    {/if}
  {/if}

  {#if article}
    {#if article.publishedTime}
      <meta
        property="article:published_time"
        content={article.publishedTime}
      />
    {/if}
    {#if article.modifiedTime}
      <meta
        property="article:modified_time"
        content={article.modifiedTime}
      />
    {/if}
    {#if article.author}
      <meta property="article:author" content={article.author} />
    {/if}
  {/if}

  {#if ldTag}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html ldTag}
  {/if}
</svelte:head>
