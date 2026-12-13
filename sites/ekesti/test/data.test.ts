import { describe, expect, it } from 'bun:test'
import { fileURLToPath } from 'node:url'

import {
  checkDataRefs,
  checkStrings,
  collectSiteData,
  collectSiteStrings,
  loadSite,
} from '@ekesti/prophecy'

import { _frames_data } from '../src/routes/(aperture)/+layout.server.ts'
import { _home_data } from '../src/routes/(aperture)/+page.server.ts'
import { _projects_data } from '../src/routes/(aperture)/projects/+page.server.ts'
import { _writing_data } from '../src/routes/(aperture)/writing/+page.server.ts'

const SITE_ROOT = fileURLToPath(new URL('..', import.meta.url))

describe('site content, co-located data, and co-located strings', () => {
  it('loads and validates all route-owned data declarations for the default locale', async () => {
    const site = await loadSite(SITE_ROOT)
    const { frames, leaders } = _frames_data.from(site, 'en')
    const home = _home_data.from(site, 'en')
    const projects = _projects_data.from(site, 'en')
    const writing = _writing_data.from(site, 'en')

    expect(frames.map((item) => [item.section, item.path])).toEqual([
      ['', '/'],
      ['projects', '/projects'],
      ['writing', '/writing'],
    ])
    expect(leaders.head.number).toBe('00')
    expect(leaders.tail.number).toBe('00')
    expect(home.slogans).toHaveLength(6)
    expect(home.observations).toHaveLength(9)
    expect(home.cards.projects.href).toBe('/projects')
    expect(home.cards.writing.href).toBe('/writing')
    expect(projects.cards.home.href).toBe('/')
    expect(writing.cards.projects.href).toBe('/projects')
  })

  it('collects and validates all co-located data and strings declarations', async () => {
    const [site, declared_strings, declared_data] = await Promise.all([
      loadSite(SITE_ROOT),
      collectSiteStrings(SITE_ROOT),
      collectSiteData(SITE_ROOT),
    ])

    expect(checkDataRefs(site, declared_data)).toEqual([])
    expect(declared_data.map((item) => item.key)).toEqual([
      'frames',
      'home',
      'projects',
      'writing',
    ])

    expect(checkStrings(site, declared_strings)).toEqual([])
    expect(declared_strings.map((item) => item.key)).toEqual([
      'command.copy',
      'command.failed',
      'discovery.explore',
      'doc.languages',
      'doc.untranslated',
      'film.nav',
      'footer.copyright',
      'header.github',
      'header.home',
      'header.search',
      'margins.frame',
      'margins.next',
      'margins.previous',
      'margins.step',
      'observer.log',
      'stars.count',
      'stars.label',
      'stars.org',
      'stars.total',
      'viewfinder.canvas',
      'viewfinder.film',
      'viewfinder.gate',
      'viewfinder.toolbar',
    ])
  })
})
