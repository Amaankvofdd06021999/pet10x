"use client"

import { useCallback, useState } from "react"

import { undoable } from "@/components/undoable"

/**
 * Removing a record from a pet's page, with five seconds to take it back.
 *
 * The row leaves the list at once and the delete is only sent when the Undo
 * toast runs out, so Undo has nothing to re-create. The timer lives outside
 * React: leaving the page inside the window still deletes. A refused delete
 * puts the row back and says why.
 *
 *   const { isHidden, remove } = useUndoableRemove()
 *   remove(v.id, "Vaccination removed", () => deletePetVaccination(v.id), refetch)
 */
export function useUndoableRemove() {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set())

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

  const isHidden = useCallback((id: string) => hidden.has(id), [hidden])

  return { isHidden, remove }
}
