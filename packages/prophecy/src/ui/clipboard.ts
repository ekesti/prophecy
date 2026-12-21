/**
 * Minimal clipboard API surface so callers and tests work without DOM lib
 * globals.
 */
export interface ClipboardHost {
  readonly navigator?: {
    readonly clipboard?: {
      writeText(text: string): Promise<void>
    }
  }
}

/**
 * Configuration options for {@link createClipboard}.
 */
export interface ClipboardOptions {
  /**
   * Duration in milliseconds before `copied` resets to `false`.
   */
  readonly resetMs?: number
  /**
   * Invoked whenever `copied` transitions.
   */
  readonly onChange?: (copied: boolean) => void
  /**
   * Optional host override for testing or custom runtimes.
   */
  readonly host?: ClipboardHost
}

/**
 * Controller managing clipboard writes and timed confirmation state.
 */
export interface ClipboardController {
  readonly copied: boolean
  copy(text: string): Promise<boolean>
  reset(): void
  destroy(): void
}

const DEFAULT_RESET_MS = 1600

function default_host(): ClipboardHost {
  return globalThis as unknown as ClipboardHost
}

/**
 * Writes text via the async Clipboard API and returns whether the write
 * succeeded.
 *
 * @param text Text to write to the clipboard.
 * @param host Optional host override for non-DOM environments.
 *
 * @returns `true` if `writeText` resolved, otherwise `false`.
 */
export async function writeClipboard(
  text: string,
  host: ClipboardHost = default_host(),
): Promise<boolean> {
  const writer = host.navigator?.clipboard

  if (!writer) return false
  try {
    await writer.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Creates a small copy-with-reset controller for buttons and anchors. Call
 * `destroy()` on unmount to cancel any pending reset timer.
 *
 * @param options Timer duration, change listener, and optional host.
 *
 * @returns Controller with `copied`, `copy()`, `reset()`, and `destroy()`.
 */
export function createClipboard(
  options: ClipboardOptions = {},
): ClipboardController {
  const resetMs = options.resetMs ?? DEFAULT_RESET_MS
  const host = options.host ?? default_host()
  let copied = false
  let timer: ReturnType<typeof setTimeout> | undefined

  function set_copied(next: boolean): void {
    if (copied === next) return
    copied = next
    options.onChange?.(next)
  }

  function clear_timer(): void {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
  }

  function reset(): void {
    clear_timer()
    set_copied(false)
  }

  async function copy(text: string): Promise<boolean> {
    const ok = await writeClipboard(text, host)

    clear_timer()
    set_copied(ok)
    if (ok && resetMs > 0) {
      timer = setTimeout(reset, resetMs)
    }
    return ok
  }

  return {
    get copied() {
      return copied
    },
    copy,
    reset,
    destroy: clear_timer,
  }
}
