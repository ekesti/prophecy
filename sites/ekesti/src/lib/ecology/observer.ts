export interface Observation {
  /**
   * Which landscape marker (0, 1, or 2) this log line is observing.
   */
  site: 0 | 1 | 2
  message: string
  status: string
}

export interface FeedRow {
  id: number
  site: 0 | 1 | 2
  text: string
  status: string
}

export interface FeedState {
  rows: FeedRow[]
  /**
   * True while a newly appended 4th row is smoothly scrolling the track up
   * by one row height before the departed top row is trimmed in place.
   */
  shifting: boolean
}

export const OBSERVATIONS: readonly Observation[] = [
  { site: 0, message: 'beacon steady above the mist', status: 'LOCK' },
  { site: 1, message: 'deck lamps warm in low fog', status: 'WARM' },
  { site: 2, message: 'valley crossing quiet after dusk', status: 'STILL' },
  {
    site: 0,
    message: 'ridge air clearing along north crest',
    status: 'CLEAR',
  },
  { site: 2, message: 'flock passing west over pines', status: 'DRIFT' },
  { site: 1, message: 'lift car resting at lower bench', status: 'IDLE' },
  { site: 0, message: 'upper relay holding quiet signal', status: 'SYNC' },
  { site: 2, message: 'stream mist rising under span', status: 'SLOW' },
  { site: 1, message: 'field log written to local archive', status: 'OK' },
]

const CHAR_MS = 28
const DWELL_MS = 2700
export const SCROLL_MS = 520

function to_row(id: number, entry: Observation, chars?: number): FeedRow {
  const full = entry.message
  const partial = chars !== undefined && chars < full.length
  return {
    id,
    site: entry.site,
    text: partial ? full.slice(0, chars) : full,
    status: partial ? '' : entry.status,
  }
}

export function initial_feed(): FeedState {
  return {
    rows: [
      to_row(0, OBSERVATIONS[0]),
      to_row(1, OBSERVATIONS[1]),
      to_row(2, OBSERVATIONS[2]),
    ],
    shifting: false,
  }
}

function settle_feed(seed: FeedState): FeedState {
  const rows = seed.rows.slice(-3).map((row) => {
    const entry = OBSERVATIONS[row.id % OBSERVATIONS.length]
    return to_row(row.id, entry)
  })
  return { rows, shifting: false }
}

/**
 * Drives the automatic line-by-line field observation log: appends a new
 * numbered row beneath the viewport, smoothly scrolls the track up by one
 * row height to push the oldest line out through the top fade, trims it
 * invisibly after the glide lands, and types the incoming observation.
 */
export function run_observer(
  commit: (state: FeedState) => void,
  onsite: (site: 0 | 1 | 2) => void,
  seed?: FeedState,
): () => void {
  let state = seed ? settle_feed(seed) : initial_feed()
  const last = state.rows[state.rows.length - 1]
  let next_id = last.id + 1
  let cursor = next_id % OBSERVATIONS.length
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let raf_a = 0
  let raf_b = 0
  let stopped = false

  function after(ms: number, fn: () => void): void {
    const id = setTimeout(() => {
      timers.delete(id)
      if (!stopped) {
        fn()
      }
    }, ms)
    timers.add(id)
  }

  function emit(rows: FeedRow[], shifting: boolean): void {
    state = { rows, shifting }
    commit(state)
  }

  function type_next(id: number, entry: Observation, chars: number): void {
    emit(
      [...state.rows.slice(0, -1), to_row(id, entry, chars)],
      state.shifting,
    )
    if (chars < entry.message.length) {
      after(CHAR_MS, () => {
        type_next(id, entry, chars + 1)
      })
      return
    }
    after(DWELL_MS, push_line)
  }

  function push_line(): void {
    const entry = OBSERVATIONS[cursor]
    cursor = (cursor + 1) % OBSERVATIONS.length
    const id = next_id
    next_id += 1
    onsite(entry.site)
    emit([...state.rows, to_row(id, entry, 0)], false)
    raf_a = requestAnimationFrame(() => {
      raf_b = requestAnimationFrame(() => {
        if (stopped) {
          return
        }
        emit(state.rows, true)
        after(120, () => {
          type_next(id, entry, 1)
        })
        after(SCROLL_MS + 40, () => {
          emit(state.rows.slice(1), false)
        })
      })
    })
  }

  if (seed?.shifting) {
    commit(state)
  }
  onsite(last.site)
  after(DWELL_MS, push_line)

  return () => {
    stopped = true
    cancelAnimationFrame(raf_a)
    cancelAnimationFrame(raf_b)
    for (const id of timers) {
      clearTimeout(id)
    }
    timers.clear()
    if (state.shifting || state.rows.length > 3) {
      commit(settle_feed(state))
    }
  }
}
