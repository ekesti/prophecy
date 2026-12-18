export const formats = {
  og: { label: 'Open Graph', width: 1200, height: 630 },
  banner: { label: 'Banner', width: 1500, height: 500 },
  square: { label: 'Square', width: 1080, height: 1080 },
  portrait: { label: 'Portrait', width: 1080, height: 1350 },
} as const

export const scenes = {
  outpost: {
    name: 'Outpost',
    number: '01',
    ink: '#c8431f',
    light: '#ed7851',
  },
  vault: {
    name: 'Seed Vault',
    number: '02',
    ink: '#24694d',
    light: '#6ebb98',
  },
  relay: {
    name: 'Cloud Relay',
    number: '03',
    ink: '#b6521e',
    light: '#f39b5f',
  },
} as const

export type Scene = keyof typeof scenes
export type Format = keyof typeof formats
export const scene_ids = Object.keys(scenes) as Scene[]
export const format_ids = Object.keys(formats) as Format[]
export const limits = { title: 48, caption: 112, imprint: 32 }

export interface Design {
  format: Format
  scene: Scene
  title: string
  caption: string
  imprint: string
  stock: 'paper' | 'ink'
  stamp: boolean
  zoom: number
}

export const original: Design = {
  format: 'og',
  scene: 'outpost',
  title: 'Synthetic\nEcology',
  caption:
    'An independent group exploring software, craft, and open systems.',
  imprint: 'ekesti.org',
  stock: 'paper',
  stamp: true,
  zoom: 100,
}

export function parse_design(params: URLSearchParams): Design {
  const text = (key: keyof typeof limits) =>
    (params.get(key) ?? original[key]).slice(0, limits[key])
  const select = <Key extends 'format' | 'scene' | 'stock'>(
    key: Key,
    options: Design[Key][],
  ) => options.find((option) => option === params.get(key)) ?? original[key]
  return {
    format: select('format', format_ids),
    scene: select('scene', scene_ids),
    stock: select('stock', ['paper', 'ink']),
    title: text('title'),
    caption: text('caption'),
    imprint: text('imprint'),
    stamp: params.get('stamp') !== 'false',
    zoom: Math.min(
      160,
      Math.max(100, Math.round(Number(params.get('zoom')) || 100)),
    ),
  }
}

export function link(design: Design, path = '/postcard'): string {
  const params = new URLSearchParams()
  for (const key of Object.keys(original) as (keyof Design)[]) {
    if (design[key] !== original[key]) params.set(key, String(design[key]))
  }
  return params.size ? `${path}?${params}` : path
}
