import AccordionItem from './mdc/accordion-item.svelte'
import Accordion from './mdc/accordion.svelte'
import Badge from './mdc/badge.svelte'
import Callout from './mdc/callout.svelte'
import Card from './mdc/card.svelte'
import Cards from './mdc/cards.svelte'
import CodeGroup from './mdc/code-group.svelte'
import FileTree from './mdc/file-tree.svelte'
import Kbd from './mdc/kbd.svelte'
import ParamField from './mdc/param-field.svelte'
import Step from './mdc/step.svelte'
import Steps from './mdc/steps.svelte'
import Tab from './mdc/tab.svelte'
import Tabs from './mdc/tabs.svelte'
import ProseA from './prose/prose-a.svelte'
import ProseBlockquote from './prose/prose-blockquote.svelte'
import ProseH2 from './prose/prose-h2.svelte'
import ProseH3 from './prose/prose-h3.svelte'
import ProseH4 from './prose/prose-h4.svelte'
import ProseHeading from './prose/prose-heading.svelte'
import ProsePre from './prose/prose-pre.svelte'
import ProseTable from './prose/prose-table.svelte'

/**
 * Default Comark component registry for Prophecy Docs. Passes directly to
 * `<MarkdownDocument components={docsComponents} />` and merges cleanly
 * with site overrides (`{ ...docsComponents, ...site }`).
 */
export const docsComponents = {
  // Prose overrides (resolved by Comark as `Prose${Pascal}`)
  ProsePre,
  ProseBlockquote,
  ProseTable,
  ProseH2,
  ProseH3,
  ProseH4,
  ProseA,

  // Built-in MDC components + aliases
  Callout,
  Alert: Callout,
  Tabs,
  Tab,
  CodeGroup,
  Steps,
  Step,
  Cards,
  Card,
  Accordion,
  AccordionItem,
  FileTree,
  Badge,
  Kbd,
  ParamField,
  Field: ParamField,
} as const

export type DocsComponents = typeof docsComponents

export {
  Accordion,
  AccordionItem,
  Badge,
  Callout,
  Callout as Alert,
  Card,
  Cards,
  CodeGroup,
  FileTree,
  Kbd,
  ParamField,
  ParamField as Field,
  ProseA,
  ProseBlockquote,
  ProseH2,
  ProseH3,
  ProseH4,
  ProseHeading,
  ProsePre,
  ProseTable,
  Step,
  Steps,
  Tab,
  Tabs,
}
