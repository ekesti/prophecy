import { read } from '$app/server'
import archivo from '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2'
import { GlobalFonts, createCanvas, loadImage } from '@napi-rs/canvas'
import { error } from '@sveltejs/kit'
import { render } from 'svelte/server'

import { type Plate, load_plate } from '#lib/postcard/art.ts'
import Card from '#lib/postcard/card.svelte'
import { type Scene, formats, parse_design } from '#lib/postcard/design.ts'
import { standalone } from '#lib/postcard/print.ts'

import type { RequestHandler } from './$types'

export const prerender = false

const plates = new Map<Scene, Promise<Plate>>()
const cache = 'public, max-age=3600, s-maxage=86400'
const metrics = createCanvas(1, 1).getContext('2d')

async function bytes(asset: string) {
  return Buffer.from(await read(asset).arrayBuffer())
}

async function artwork(scene: Scene) {
  const plate =
    plates.get(scene) ??
    load_plate(
      scene,
      async (url) =>
        `data:image/webp;base64,${(await bytes(url)).toString('base64')}`,
    )
  plates.set(scene, plate)
  return plate.catch((reason: unknown) => {
    plates.delete(scene)
    throw reason
  })
}

export const GET: RequestHandler = async ({ url, params }) => {
  if (params.ext !== 'svg' && params.ext !== 'png') error(404)
  const design = parse_design(url.searchParams)
  const [plate, font] = await Promise.all([
    artwork(design.scene),
    bytes(archivo),
  ])
  if (!GlobalFonts.has('Archivo Variable')) {
    GlobalFonts.register(font, 'Archivo Variable')
  }
  const { body } = render(Card, { props: { design, plate, metrics } })
  const svg = body.replaceAll(/<!--[\s\S]*?-->/g, '').trim()
  if (params.ext === 'svg') {
    const source = standalone(
      svg,
      `data:font/woff2;base64,${font.toString('base64')}`,
    )
    return new Response(source, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': cache,
        'Content-Security-Policy':
          "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'",
      },
    })
  }
  const { width, height } = formats[design.format]
  const canvas = createCanvas(width, height)
  const image = await loadImage(Buffer.from(svg))
  canvas.getContext('2d').drawImage(image, 0, 0)
  return new Response(new Uint8Array(await canvas.encode('png')), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': cache },
  })
}
