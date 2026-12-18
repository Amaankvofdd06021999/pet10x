"use client"

import { toast } from "sonner"

import { deferAction, UNDO_WINDOW_MS, type DeferredActionOptions } from "@/lib/deferred-action"

/**
 * Run a permanent action with a five-second Undo toast. The row disappears at
 * once; the write happens when the toast runs out. A refused write puts the
 * row back and the toast is replaced by the reason.
 *
 *   undoable("Vaccination deleted", {
 *     hide: () => setHidden((h) => [...h, id]),
 *     restore: () => setHidden((h) => h.filter((x) => x !== id)),
 *     commit: () => deleteVaccination(id),
 *   })
 */
export function undoable(message: string, opts: Omit<DeferredActionOptions, "onError" | "delayMs">) {
  const shown: { id?: string | number } = {}
  const handle = deferAction({
    ...opts,
    onError: (error) => {
      if (shown.id !== undefined) toast.dismiss(shown.id)
      toast.error(error)
    },
  })
  shown.id = toast(message, {
    duration: UNDO_WINDOW_MS,
    action: { label: "Undo", onClick: () => handle.undo() },
  })
  return handle
}
