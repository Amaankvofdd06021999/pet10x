"use client"

import { useSyncExternalStore } from "react"

/* Tailwind's `md`: the width at which the sidebar replaces the tab bar. */
const WIDE = "(min-width: 768px)"

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(WIDE)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

/**
 * True at `md` and up, false below, null before the browser has said (on the
 * server, and while hydrating).
 *
 * The tab bar and the sidebar are both mounted at every width and hidden with
 * CSS. Work that only the visible one should do, like loading the manager's
 * queue counts, waits on this so it runs once rather than twice, and not at
 * all before the width is known.
 */
export function useWideScreen(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => null,
  )
}
