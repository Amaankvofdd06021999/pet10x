import type { WorkState } from "./work-state"

/**
 * One row in a "Needs you" list: something waiting on this person, with the
 * action that clears it. Every workspace leads with one of these lists.
 */
export type NeedsYouItem = {
  id: string
  label: string
  detail?: string
  state?: WorkState
  /** Lower comes first. Rows without one sort after those with one. */
  priority?: number
  action?: { label: string; onClick: () => void }
  /** Opening the row goes to where the work is. */
  onOpen?: () => void
}

export const NEEDS_YOU_MAX = 5

const DEFAULT_PRIORITY = 100

export function visibleNeedsYou(
  items: NeedsYouItem[],
  max: number = NEEDS_YOU_MAX,
): { shown: NeedsYouItem[]; hidden: number } {
  const sorted = items
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        (a.item.priority ?? DEFAULT_PRIORITY) - (b.item.priority ?? DEFAULT_PRIORITY) || a.index - b.index,
    )
    .map(({ item }) => item)
  return { shown: sorted.slice(0, max), hidden: Math.max(0, sorted.length - max) }
}
