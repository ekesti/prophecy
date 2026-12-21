import city from '#lib/ecology/arc-city.webp'
import lookout from '#lib/ecology/arc-lookout.webp'
import skyline from '#lib/ecology/arc-range.webp'
import dusk from '#lib/ecology/arc-sky.webp'
import span from '#lib/ecology/arc-span.webp'
import bridge from '#lib/ecology/bridge.webp'
import horizon from '#lib/ecology/horizon.webp'
import mist from '#lib/ecology/mist.webp'
import outpost from '#lib/ecology/outpost.webp'
import pines from '#lib/ecology/pines.webp'
import ridge from '#lib/ecology/ridge.webp'
import valley from '#lib/ecology/valley.webp'
import grove from '#lib/ecology/vault-grove.webp'
import peaks from '#lib/ecology/vault-range.webp'
import jade from '#lib/ecology/vault-sky.webp'
import spires from '#lib/ecology/vault-spires.webp'
import station from '#lib/ecology/vault-station.webp'

import type { Scene } from './design'

type _Layer = readonly [string, number, number, number, number]
const fog: _Layer = [mist, 0, 245, 820, 155]

function landscape(
  sky: string,
  range: string,
  middle: string,
  structure: string,
  foreground: string,
): _Layer[] {
  return [
    [sky, -12, 0, 844, 490],
    [range, -6, 164, 832, 386],
    [middle, -12, 84, 844, 466],
    fog,
    [structure, -18, 76, 856, 474],
    [foreground, -36, 136, 892, 424],
  ]
}

const plates: Record<Scene, _Layer[]> = {
  outpost: [
    [horizon, -12, 0, 844, 420],
    [ridge, 0, 180, 820, 245],
    [valley, -10, 220, 840, 340],
    fog,
    [outpost, 32, 96, 668, 356],
    [bridge, -22, 180, 864, 380],
    [pines, -38, 150, 896, 400],
  ],
  vault: landscape(jade, peaks, spires, station, grove),
  relay: landscape(dusk, skyline, city, span, lookout),
}

export type Plate = Awaited<ReturnType<typeof load_plate>>

export async function load_plate(
  scene: Scene,
  load: (url: string) => Promise<string>,
) {
  return Promise.all(
    plates[scene].map(async (layer) => {
      const [url, ...box] = layer
      return {
        image: await load(url),
        box,
        alpha: layer === fog ? 0.18 : 1,
      }
    }),
  )
}
