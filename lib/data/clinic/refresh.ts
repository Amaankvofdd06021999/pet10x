/**
 * Keeping a board fresh without hammering the database.
 *
 * The Today board and the Emergency screen are left open all day on a desk
 * computer, so they re-read on their own. Never more often than every 20
 * seconds, never while the tab is hidden, and at once when someone comes back
 * to a tab that has been away longer than that.
 */
export const MIN_REFRESH_MS = 20_000

/** Today and Emergency: the screens someone watches for who walks in. */
export const BOARD_REFRESH_MS = 20_000

/** The interval actually used, or null when the read should not repeat. */
export function refreshEvery(ms: number | undefined): number | null {
  if (ms === undefined || !Number.isFinite(ms) || ms <= 0) return null
  return Math.max(ms, MIN_REFRESH_MS)
}

/** How long to wait before the next read, given when the last one started. */
export function nextRefreshDelay(lastAt: number | null, now: number, everyMs: number): number {
  if (lastAt === null) return 0
  return Math.max(0, lastAt + everyMs - now)
}

/** "Updated 10s ago" under a board, so a stale screen says so. */
export function updatedAgoLabel(at: number | null, now: number): string {
  if (at === null) return ""
  const seconds = Math.max(0, Math.floor((now - at) / 1000))
  if (seconds < 5) return "Updated just now"
  if (seconds < 60) return `Updated ${seconds}s ago`
  return `Updated ${Math.floor(seconds / 60)} min ago`
}
