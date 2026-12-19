<script lang="ts">
  import '@fontsource-variable/archivo/standard.css'
  import './studio.css'
  import { page } from '$app/state'
  import { SeoHead } from '@ekesti/prophecy/ui'
  import Check from '@lucide/svelte/icons/check'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import Download from '@lucide/svelte/icons/download'
  import Grid from '@lucide/svelte/icons/grid-3x3'
  import Link from '@lucide/svelte/icons/link'
  import Maximize from '@lucide/svelte/icons/maximize-2'
  import Minimize from '@lucide/svelte/icons/minimize-2'
  import Redo from '@lucide/svelte/icons/redo-2'
  import Reset from '@lucide/svelte/icons/rotate-ccw'
  import Stamp from '@lucide/svelte/icons/stamp'
  import Undo from '@lucide/svelte/icons/undo-2'
  import { onMount, untrack } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'

  import Logo from '#lib/brand/logo.svelte'
  import { type Plate, load_plate } from '#lib/postcard/art.ts'
  import Card from '#lib/postcard/card.svelte'
  import {
    type Design,
    type Scene,
    format_ids,
    formats,
    limits,
    link,
    original,
    scene_ids,
    scenes,
  } from '#lib/postcard/design.ts'
  import Layers from '#lib/postcard/layers.svelte'
  import type { Metrics } from '#lib/postcard/print.ts'
  import {
    type FileType,
    download,
    embed,
    types,
  } from '#lib/postcard/proof.ts'

  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  let design = $state<Design>(untrack(() => ({ ...data.design })))
  const format = $derived(formats[design.format])
  const scene = $derived(scenes[design.scene])
  const canonical = $derived(new URL('/postcard', page.url.origin).href)
  const ogTitle = $derived(data.design.title.replaceAll('\n', ' '))
  const ogImageAlt = $derived(`${ogTitle} — ${data.design.caption}`)
  const ogSize = $derived(formats[data.design.format])
  const plates = $state<Partial<Record<Scene, Plate>>>({})
  const current = $derived(plates[design.scene])
  let metrics = $state.raw<Metrics>()
  let sheet: HTMLDivElement
  let menu: HTMLDivElement
  const ready = $derived(Boolean(current && metrics))
  let failed = $state(false)
  let expanded = $state(false)
  let guides = $state(false)
  let type = $state<FileType>('PNG')
  let notice = $state('')
  let timer: ReturnType<typeof setTimeout>
  const history = $state<Design[]>([untrack(() => ({ ...design }))])
  let position = $state(0)
  const pending = $derived(link(design) !== link(history[position]))

  function commit(change: Partial<Design> = {}) {
    Object.assign(design, change)
    if (!pending) return
    history.splice(position + 1, Infinity, { ...design })
    if (history.length > 60) history.shift()
    position = history.length - 1
  }

  function move(step: number) {
    if (!history[position + step]) return
    position += step
    design = { ...history[position] }
  }

  function is_undo(event: KeyboardEvent) {
    return (
      (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z'
    )
  }

  function shortcut(event: KeyboardEvent) {
    if (event.key === 'Escape') expanded = false
    if (!is_undo(event)) return
    if (document.querySelector('input:focus,textarea:focus')) return
    event.preventDefault()
    move(event.shiftKey ? 1 : -1)
  }

  function notify(message: string) {
    clearTimeout(timer)
    notice = message
    timer = setTimeout(() => {
      notice = ''
    }, 2600)
  }

  async function share(image?: 'png' | 'svg') {
    const url = new URL(
      link(design, image ? `/postcard/image.${image}` : '/postcard'),
      location.origin,
    )
    menu.hidePopover()
    try {
      await navigator.clipboard.writeText(url.href)
      notify(image ? 'Image URL copied' : 'Editor link copied')
    } catch {
      window.prompt('Copy link', url.href)
    }
  }

  async function save(file: FileType) {
    const proof = sheet.querySelector('svg')
    if (!proof) return
    type = file
    menu.hidePopover()
    try {
      await download(proof, design, file)
      notify(`${file} exported`)
    } catch {
      notify(`${file} unavailable. Try PNG instead.`)
    }
  }

  async function prepare() {
    failed = false
    try {
      await document.fonts.load('900 100px "Archivo Variable"')
      metrics =
        document.createElement('canvas').getContext('2d') ?? undefined
      await Promise.all(
        scene_ids.map(async (id) => {
          plates[id] = await load_plate(id, embed)
        }),
      )
    } catch {
      failed = true
    }
  }

  onMount(() => {
    void prepare()
    return () => clearTimeout(timer)
  })

  $effect(() => {
    const { stock, format: size } = design
    if (!current || prefersReducedMotion.current) return
    const animation = sheet.animate(
      [
        { opacity: 0.55, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        id: `${stock}-${size}`,
        duration: 240,
        easing: 'cubic-bezier(.2,.9,.35,1)',
      },
    )
    return () => animation.cancel()
  })
</script>

<SeoHead
  title="Postcard Studio · Ekesti Labs"
  description="Compose and export illustrated Ekesti Labs postcards, social previews and banners."
  {canonical}
  generator="Prophecy"
  themeColor="#171614"
  colorScheme="dark"
  openGraph={{
    type: 'website',
    title: ogTitle,
    description: data.design.caption,
    url: canonical,
    siteName: 'Ekesti Labs',
    image: data.image,
    imageWidth: ogSize.width,
    imageHeight: ogSize.height,
    imageAlt: ogImageAlt,
  }}
  twitter={{
    card: 'summary_large_image',
    title: ogTitle,
    description: data.design.caption,
    image: data.image,
    imageAlt: ogImageAlt,
  }}
/>

<svelte:window onkeydown={shortcut} />

<main class="studio" class:expanded style:--signal={scene.light}>
  <header class="masthead">
    <a href="/" aria-label="Ekesti Labs home" data-sveltekit-reload
      ><Logo label="" /></a
    >
    <h1>Postcard Studio</h1>
    <button
      class="share"
      onclick={() => void share()}
      aria-label="Copy editor link"
      title="Copy editor link"
    >
      <Link size={16} /><span>Copy link</span>
    </button>
    <div class="export">
      <button disabled={!ready} onclick={() => void save(type)}>
        <Download size={16} /> Export <span>{type}</span>
      </button>
      <button popovertarget="export-formats" aria-label="Export options"
        ><ChevronDown size={16} /></button
      >
    </div>
    <div
      class="export-menu"
      bind:this={menu}
      id="export-formats"
      popover="auto"
    >
      {#each Object.keys(types) as file (file)}
        <button
          disabled={!ready}
          onclick={() => void save(file as FileType)}
        >
          <Download size={15} /> Download {file}
        </button>
      {/each}
      <button onclick={() => void share('png')}
        ><Link size={15} /> Copy PNG URL</button
      >
      <button onclick={() => void share('svg')}
        ><Link size={15} /> Copy SVG URL</button
      >
    </div>
  </header>

  <section class="bench" aria-label="Live preview">
    <div class="tools">
      <span class="live">Live preview</span>
      <span class="dimensions">{format.width} × {format.height} px</span>
      <button
        aria-label="Undo"
        title="Undo"
        disabled={!position && !pending}
        onclick={() => move(-1)}><Undo /></button
      >
      <button
        aria-label="Redo"
        title="Redo"
        disabled={pending || position === history.length - 1}
        onclick={() => move(1)}><Redo /></button
      >
      <i></i>
      <button
        aria-label="Composition guides"
        title="Composition guides"
        aria-pressed={guides}
        onclick={() => {
          guides = !guides
        }}><Grid /></button
      >
      <button
        aria-label={expanded ? 'Exit full preview' : 'Full preview'}
        title={expanded ? 'Exit full preview' : 'Full preview'}
        onclick={() => {
          expanded = !expanded
        }}
      >
        {#if expanded}<Minimize />{:else}<Maximize />{/if}
      </button>
    </div>
    <div class="stage">
      <div
        bind:this={sheet}
        class="sheet"
        style:--ratio={format.width / format.height}
      >
        {#if current && metrics}
          <Card {design} plate={current} {metrics} />
          {#if guides}<div aria-hidden="true" class="guides"></div>{/if}
        {:else}
          <div class="loading">
            {#if failed}<button onclick={() => void prepare()}
                >Retry loading artwork</button
              >{:else}Preparing artwork…{/if}
          </div>
        {/if}
      </div>
    </div>
    <div class="filmstrip" role="group" aria-label="Artwork">
      {#each scene_ids as id (id)}
        {@const option = scenes[id]}
        {@const plate = plates[id]}
        <button
          style:--tint={option.light}
          aria-pressed={design.scene === id}
          onclick={() => commit({ scene: id })}
        >
          <span class="negative">
            {#if plate}
              <svg
                viewBox="0 0 820 555"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <Layers {plate} />
              </svg>
            {/if}
          </span>
          <span class="plate-name"
            ><small>FIG. {option.number}</small>{option.name}</span
          >
          {#if design.scene === id}<Check size={16} />{/if}
        </button>
      {/each}
    </div>
  </section>

  <aside aria-label="Postcard settings">
    <section>
      <div class="section-head">
        <h2>Format</h2>
        <button class="reset" onclick={() => commit(original)}
          ><Reset size={13} />Reset</button
        >
      </div>
      <div class="formats">
        {#each format_ids as id (id)}
          {@const option = formats[id]}
          <button
            aria-pressed={design.format === id}
            onclick={() => commit({ format: id })}
          >
            <i style:aspect-ratio={option.width / option.height}></i>
            <span
              >{option.label}<small>{option.width} × {option.height}</small
              ></span
            >
          </button>
        {/each}
      </div>
    </section>
    <section class="fields">
      <h2>Content</h2>
      <label
        >Title<span>{design.title.length} / {limits.title}</span>
        <textarea
          rows="2"
          maxlength={limits.title}
          bind:value={design.title}
          onchange={() => commit()}></textarea>
      </label>
      <label
        >Caption
        <textarea
          rows="3"
          maxlength={limits.caption}
          bind:value={design.caption}
          onchange={() => commit()}></textarea>
      </label>
      <label
        >Imprint
        <input
          maxlength={limits.imprint}
          bind:value={design.imprint}
          onchange={() => commit()}
        />
      </label>
    </section>
    <section class="finish">
      <h2>Finish</h2>
      <div class="stock" role="group" aria-label="Stock">
        <button
          aria-pressed={design.stock === 'paper'}
          onclick={() => commit({ stock: 'paper' })}><i></i>Paper</button
        >
        <button
          aria-pressed={design.stock === 'ink'}
          onclick={() => commit({ stock: 'ink' })}><i></i>Ink</button
        >
      </div>
      <label class="zoom"
        >Artwork zoom<span>{design.zoom}%</span>
        <input
          type="range"
          min="100"
          max="160"
          bind:value={design.zoom}
          onchange={() => commit()}
        />
      </label>
      <button
        class="seal"
        role="switch"
        aria-checked={design.stamp}
        onclick={() => commit({ stamp: !design.stamp })}
      >
        <Stamp size={16} /> Postmark <i></i>
      </button>
    </section>
  </aside>
  <div class="notice" role="status">{notice}</div>
</main>
