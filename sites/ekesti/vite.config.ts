import { loadSite, sitePaths } from '@ekesti/prophecy'
import { prophecy } from '@ekesti/prophecy/vite'
import adapter from '@sveltejs/adapter-vercel'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig(async () => {
  const site = await loadSite('.')

  return {
    plugins: [
      prophecy(),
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
          entries: [...sitePaths(site)],
          handleHttpError: 'fail',
          handleMissingId: 'fail',
          handleUnseenRoutes: 'ignore',
        },
      }),
    ],
  }
})
