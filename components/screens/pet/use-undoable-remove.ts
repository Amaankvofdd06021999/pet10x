"use client"

import { useCallback, useSyncExternalStore } from "react"

import { undoable } from "@/components/undoable"

/**
 * Removing a record from a pet's page, with five seconds to take it back.
 *
 * The row leaves the list at once and the delete is only sent when the Undo
 * toast runs out, so Undo has nothing to re-create. The timer lives outside
 * React: leaving the page inside the window still deletes. A refused delete
 * puts the row back and says why.
 *
 * The hidden ids live at module level, not in the tab: the pet page unmounts a
 * tab when you switch away, and a tab that remounts inside the window fetches
 * the row again (it has not been deleted yet). Every list asks this one set,
 * and a deleted id stays hidden for the session, so the row cannot reappear
 * whichever list instance happens to refetch.
 *
 *   const { isHidden, remove } = useUndoableRemove()
 *   remove(v.id, "Vaccination removed", () => deletePetVaccination(v.id), refetch)
 */
let hidden: ReadonlySet<string> = new Set()
const listeners = new Set<() => void>()

function setHidden(update: (prev: ReadonlySet<string>) => ReadonlySet<string>) {
  hidden = update(hidden)
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const snapshot = () => hidden

export function useUndoableRemove() {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot)

  const remove = useCallback(
    (
      id: string,
      message: string,
      commit: () => Promise<{ error: string | null }>,
      /** Runs once the delete has gone through, e.g. the list's refetch. */
      after?: () => void,
    ) =>
      undoable(message, {
        hide: () => setHidden((prev) => new Set(prev).add(id)),
        restore: () =>
          setHidden((prev) => {
            const next = new Set(prev)
            next.delete(id)
            return next
          }),
        commit: async () => {
          const result = await commit()
          if (!result.error) after?.()
          return result
        },
      }),
    [],
  )

  const isHidden = useCallback((id: string) => current.has(id), [current])

  return { isHidden, remove }
}
