"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"
import { loadErrorSentence } from "./load-error"
import { refreshEvery, nextRefreshDelay } from "./refresh"

export type Db = SupabaseClient<Database>

export interface LiveResult<T> {
  data: T
  isLoading: boolean
  error: string | null
  refetch: () => void
  /** When the data last loaded (ms since epoch), or null before the first load. */
  updatedAt: number | null
}

export interface LiveOptions {
  /**
   * Re-read on its own every this many ms (never under 20 s), and when the
   * window comes back into focus. Paused while the tab is hidden.
   */
  refreshMs?: number
}

/**
 * One fetch hook for the whole clinic layer.
 *
 * The rest of `lib/data` hand-rolls this shape about forty times, and the
 * diligence review counted the drift that produced: two incompatible result
 * types under one barrel and a dozen screens that silently drop `error`.
 * Everything here returns the same object, so a screen can rely on it.
 *
 * `what` is a plain noun phrase ("patients", "the schedule") that names the
 * read in its error: "Couldn't load patients. Try again."
 *
 * `load` is expected to THROW on failure — use `must()` below.
 *
 * A background refresh (`refreshMs`) is quiet: it never shows the spinner,
 * and if it fails the screen keeps what it had rather than swapping the board
 * for an error. "Updated 2 min ago" (`updatedAt`) is what tells on it.
 */
export function useLive<T>(
  what: string,
  initial: T,
  load: (db: Db) => Promise<T>,
  deps: readonly unknown[],
  enabled = true,
  options: LiveOptions = {},
): LiveResult<T> {
  const [data, setData] = useState<T>(initial)
  const [isLoading, setLoading] = useState<boolean>(enabled)
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const [tick, setTick] = useState(0)
  // Set just before a background refresh bumps `tick`; read once by the load.
  const quiet = useRef(false)
  // When the last read started, so focus and the timer never stack reads.
  const lastStart = useRef<number | null>(null)

  const refetch = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    const silent = quiet.current
    quiet.current = false
    if (!enabled) {
      setLoading(false)
      return
    }
    const db = getSupabaseBrowserClient()
    if (!db) {
      setLoading(false)
      setError("Supabase is not configured.")
      return
    }
    let cancelled = false
    lastStart.current = Date.now()
    if (!silent) setLoading(true)
    load(db)
      .then((value) => {
        if (cancelled) return
        setData(value)
        setError(null)
        setUpdatedAt(Date.now())
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (silent) {
          console.error(`[clinic] background refresh of ${what}`, err)
          return
        }
        setError(loadErrorSentence(what, err))
      })
      .finally(() => {
        if (!cancelled && !silent) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled])

  const every = refreshEvery(options.refreshMs)
  useEffect(() => {
    if (!enabled || every === null) return
    let timer: ReturnType<typeof setTimeout> | null = null
    const stop = () => {
      if (timer !== null) clearTimeout(timer)
      timer = null
    }
    const run = () => {
      timer = null
      if (document.visibilityState !== "visible") return
      // A Retry or a save may have re-read in the meantime; wait it out.
      const wait = nextRefreshDelay(lastStart.current, Date.now(), every)
      if (wait > 0) {
        timer = setTimeout(run, wait)
        return
      }
      quiet.current = true
      setTick((t) => t + 1)
      timer = setTimeout(run, every)
    }
    // Coming back to the tab (or the window): read now if the last read is
    // older than the interval, otherwise when it falls due.
    const resume = () => {
      stop()
      if (document.visibilityState !== "visible") return
      timer = setTimeout(run, nextRefreshDelay(lastStart.current ?? Date.now(), Date.now(), every))
    }
    resume()
    document.addEventListener("visibilitychange", resume)
    window.addEventListener("focus", resume)
    return () => {
      stop()
      document.removeEventListener("visibilitychange", resume)
      window.removeEventListener("focus", resume)
    }
  }, [enabled, every])

  return { data, isLoading, error, refetch, updatedAt }
}

/**
 * Unwrap a PostgREST result. On failure it throws the error with its SQLSTATE
 * kept, and `useLive` turns it into a sentence naming what failed (the raw
 * message is logged there and never shown).
 */
export function must<T>(res: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (res.error) throw Object.assign(new Error(res.error.message), { code: res.error.code })
  return (res.data ?? []) as T
}

/** RPCs in this codebase answer `{ ok, error }` rather than throwing. */
export interface RpcOutcome {
  ok: boolean
  error?: string
  [key: string]: unknown
}

export function readOutcome(data: unknown): RpcOutcome {
  if (data && typeof data === "object") return data as RpcOutcome
  return { ok: false, error: "unexpected_response" }
}

export { sentenceFor } from "./sentences"
