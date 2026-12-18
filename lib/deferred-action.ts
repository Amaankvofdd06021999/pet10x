/**
 * Permanent actions that should be undoable — deleting a record, approving a
 * pet, dismissing a report — hide their row at once and only write once the
 * undo window has passed. Undo then just shows the row again; nothing has to
 * be re-created on the server.
 *
 * The timer lives outside React, so leaving the screen inside the window still
 * commits the action.
 */
export const UNDO_WINDOW_MS = 5000

export type DeferredActionOptions = {
  /** Take the row out of view now. */
  hide: () => void
  /** Put it back: after Undo, or when the write is refused. */
  restore: () => void
  /** The real write. Resolve `{ error }` with a sentence to show when refused. */
  commit: () => Promise<{ error: string | null }>
  onError?: (message: string) => void
  delayMs?: number
}

export type DeferredActionHandle = {
  undo: () => void
  /** Write now instead of waiting out the window. */
  flush: () => Promise<void>
}

export function deferAction({
  hide,
  restore,
  commit,
  onError,
  delayMs = UNDO_WINDOW_MS,
}: DeferredActionOptions): DeferredActionHandle {
  let settled = false

  const run = async () => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    let error: string | null
    try {
      error = (await commit()).error
    } catch (e) {
      error = e instanceof Error ? e.message : "Something went wrong. Try again."
    }
    if (error) {
      restore()
      onError?.(error)
    }
  }

  hide()
  const timer = setTimeout(() => void run(), delayMs)

  return {
    undo: () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      restore()
    },
    flush: run,
  }
}
