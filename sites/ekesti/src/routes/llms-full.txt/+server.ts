import { site } from 'virtual:prophecy/server'

import { _frames_data } from '../(aperture)/+layout.server'
import { _home_data } from '../(aperture)/+page.server'
import { _projects_data } from '../(aperture)/projects/+page.server'
import { _writing_data } from '../(aperture)/writing/+page.server'
import type { RequestHandler } from './$types'

export const prerender = false

const CACHE = 'public, max-age=3600, s-maxage=86400'
const POSTCARD_DESC =
  'Compose and export illustrated Ekesti Labs postcards, social previews and banners.'

function abs(origin: string, path: string): string {
  return new URL(path, origin).href
}

function facts_section(
  facts: readonly (readonly [string, string])[],
): string[] {
  return facts.map(([term, value]) => `- ${term}: ${value}`)
}

function format_links(
  origin: string,
  links: readonly (string | { label: string; href: string })[],
): string[] {
  return links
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
}

function listed_tools(
  items: readonly { name: string; detail?: string }[] | undefined,
): string[] {
  if (!items?.length) return []
  return [
    '### Listed tools',
    '',
    ...items.map((item) =>
      item.detail ? `- ${item.name}: ${item.detail}` : `- ${item.name}`,
    ),
    '',
  ]
}

function lead_line(lead: string | undefined): string[] {
  return lead ? [lead, ''] : []
}

function resolve_origin(fallback: string): string {
  return (site.spec.site.origin ?? fallback).replace(/\/+$/, '')
}

function find_frame<T extends { section: string }>(
  frames: readonly T[],
  section: string,
): T | undefined {
  return frames.find((frame) => frame.section === section)
}

export const GET: RequestHandler = ({ url }) => {
  const origin = resolve_origin(url.origin)
  const { frames } = _frames_data.load()
  const home = _home_data.load()
  const projects = _projects_data.load()
  const writing = _writing_data.load()
  const homeFrame = find_frame(frames, '') ?? frames[0]
  const projectsFrame = find_frame(frames, 'projects')
  const writingFrame = find_frame(frames, 'writing')
  const { definition } = home.cards
  const { featured, secondary, install } = projects.cards
  const { essay, principle } = writing.cards

  const body = [
    `# ${home.discovery.brand.replace(/\.$/, '')}`,
    '',
    `> ${homeFrame.lead}`,
    '',
    `Source: ${abs(origin, '/')}`,
    '',
    '## Overview',
    '',
    home.discovery.identity.join(' '),
    '',
    home.discovery.philosophy.replaceAll('\u00A0', ' '),
    '',
    `### ${definition.word} (${definition.said}, ${definition.kind})`,
    '',
    ...definition.senses.map((sense) => `- ${sense}`),
    '',
    ...facts_section(homeFrame.facts),
    '',
    '## Projects',
    '',
    `Source: ${abs(origin, '/projects')}`,
    '',
    ...lead_line(projectsFrame?.lead),
    `### ${featured.name} (${featured.version}, ${featured.meta})`,
    '',
    featured.text,
    '',
    '```sh',
    install.command,
    '```',
    '',
    `### ${secondary.name} (${secondary.version}, ${secondary.meta})`,
    '',
    secondary.text,
    '',
    ...listed_tools(projectsFrame?.items),
    '## Writing',
    '',
    `Source: ${abs(origin, '/writing')}`,
    '',
    ...lead_line(writingFrame?.lead),
    `### ${essay.title} (${essay.read})`,
    '',
    essay.standfirst,
    '',
    `> ${principle.statement}`,
    `> ${principle.gloss}`,
    '',
    '## Postcard Studio',
    '',
    `Source: ${abs(origin, '/postcard')}`,
    '',
    POSTCARD_DESC,
    '',
    '## Links',
    '',
    ...format_links(origin, home.cards.channels.links),
    '',
  ].join('\n')

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': CACHE,
    },
  })
}
