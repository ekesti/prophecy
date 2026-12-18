import archivo from '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2'

import type { Design } from './design.ts'
import { standalone } from './print.ts'

export const types = {
  PNG: 'image/png',
  JPEG: 'image/jpeg',
  WebP: 'image/webp',
  SVG: 'image/svg+xml',
} as const
export type FileType = keyof typeof types

export async function embed(url: string): Promise<string> {
  if (url.startsWith('data:')) return url
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not load postcard asset')
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Invalid postcard asset'))
    }
    reader.onerror = () => {
      reject(reader.error)
    }
    reader.readAsDataURL(blob)
  })
}

async function rasterize(svg: Blob, mime: string) {
  const url = URL.createObjectURL(svg)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    canvas.getContext('2d')!.drawImage(image, 0, 0)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob?.type === mime) resolve(blob)
          else reject(new Error('Unsupported image format'))
        },
        mime,
        0.95,
      )
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function download(
  proof: SVGSVGElement,
  design: Design,
  type: FileType,
) {
  const source = new XMLSerializer().serializeToString(proof)
  const name = `ekesti-${design.scene}-${design.format}.${type.toLowerCase()}`
  const svg = new Blob([standalone(source, await embed(archivo))], {
    type: types.SVG,
  })
  const file = type === 'SVG' ? svg : await rasterize(svg, types[type])
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(file)
  anchor.download = name
  anchor.click()
  setTimeout(() => {
    URL.revokeObjectURL(anchor.href)
  }, 1000)
}
