import {
  load_site,
  site_paths,
  url_patterns,
  write_inlang_project,
} from '@ekesti/prophecy'
import { paraglideVitePlugin } from '@inlang/paraglide-js'
import adapter from '@sveltejs/adapter-vercel'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

// Generated from prophecy.toml, so locales are written once.
const PROJECT = '.prophecy/project.inlang'

export default defineConfig(async () => {
  const site = await load_site('.')

  await write_inlang_project(site.spec, {
    project: PROJECT,
    messages: 'messages',
  })

  return {
    plugins: [
      paraglideVitePlugin({
        project: PROJECT,
        outdir: './src/lib/paraglide',
        emitTsDeclarations: true,
        strategy: ['url', 'baseLocale'],
        urlPatterns: url_patterns(site.spec),
      }),
      sveltekit({
        compilerOptions: {
          runes: ({ filename }) =>
            filename.split(/[/\\]/).includes('node_modules')
              ? undefined
              : true,
        },
        adapter: adapter(),
        prerender: {
          // Static content pages are prerendered; aperture routes use Vercel ISR.
          entries: [...site_paths(site)],
          handleHttpError: 'fail',
          handleMissingId: 'fail',
          handleUnseenRoutes: 'ignore',
        },
      }),
    ],
  }
})
