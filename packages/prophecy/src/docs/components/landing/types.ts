/**
 * A link written in TOML block props: `{ label = "…", to = "…" }`.
 */
export interface Action {
  readonly label: string
  readonly to: string
}

/**
 * One entry of a `::directory`.
 */
export interface DirectoryItem {
  readonly title: string
  /**
   * Where the item links; without it, the item is a plain fact.
   */
  readonly to?: string
  readonly text?: string
  readonly tag?: string
  /**
   * A name from the landing icon set, such as `layers` or `terminal`.
   */
  readonly icon?: string
}
