import { defineConfig } from 'oxfmt'

export default defineConfig({
  ignorePatterns: [
    'packages/comark-toml/test/fixtures/**',
    'packages/prophecy/schema/**',
    'sites/*/src/lib/paraglide/**',
  ],
  printWidth: 76,
  semi: false,
  singleQuote: true,
  sortImports: true,
  quoteProps: 'consistent',
  sortPackageJson: true,
  svelte: true,
  jsdoc: {
    commentLineStrategy: 'multiline',
    preferCodeFences: true,
    separateReturnsFromParam: true,
  },
})
