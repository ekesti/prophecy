import { site } from 'virtual:prophecy/server'

import { _frames_data } from '../(aperture)/+layout.server.ts'
import { _home_data } from '../(aperture)/+page.server.ts'
import { _projects_data } from '../(aperture)/projects/+page.server.ts'
import type { RequestHandler } from './$types'

export const prerender = false

const CACHE = 'public, max-age=3600, s-maxage=86400'
const POSTCARD_DESC =
  'Compose and export illustrated Ekesti Labs postcards, social previews and banners.'

function abs(origin: string, path: string): string {
  return new URL(path, origin).href
}

export const GET: RequestHandler = ({ url }) => {
  const origin = (site.spec.site.origin ?? url.origin).replace(/\/+$/, '')
  const { frames } = _frames_data.load()
  const home = _home_data.load()
  const projects = _projects_data.load()
  const homeFrame =
    frames.find((frame) => frame.section === '') ?? frames[0]

  const pages = [
    ...frames.map(
      (frame) =>
        `- [${frame.name}](${abs(origin, frame.path)}): ${frame.lead}`,
    ),
    `- [Postcard Studio](${abs(origin, '/postcard')}): ${POSTCARD_DESC}`,
    `- [Full text summary](${abs(origin, '/llms-full.txt')}): Complete Ekesti Labs overview, tools, and notes in Markdown.`,
  ]

  const projectLines = [
    `- ${projects.cards.featured.name}: ${projects.cards.featured.text} (${projects.cards.featured.version}, ${projects.cards.featured.meta})`,
    `- ${projects.cards.secondary.name}: ${projects.cards.secondary.text} (${projects.cards.secondary.version}, ${projects.cards.secondary.meta})`,
  ]

  const linkLines = home.cards.channels.links
    .filter(
      (entry): entry is { label: string; href: string } =>
        typeof entry !== 'string',
    )
    .map((entry) => {
      const target = entry.href.startsWith('/')
        ? abs(origin, entry.href)
        : entry.href
      return `- [${entry.label}](${target})`
    })

  const body = [
    `# ${home.discovery.brand.replace(/\.$/, '')}`,
    '',
    `> ${homeFrame.lead}`,
    '',
    '## Pages',
    '',
    ...pages,
    '',
    '## Projects',
    '',
    ...projectLines,
    '',
    '## Links',
    '',
    ...linkLines,
    '',
  ].join('\n')

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': CACHE,
    },
  })
}
