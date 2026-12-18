/**
 * The strata portal's building picker, applied the same way on every tab:
 * "all" is the whole portfolio, otherwise one building id. A row with no
 * building belongs to the portfolio view only.
 */
export type StrataScope = string | "all"

export function inScope(scope: StrataScope, buildingId: string | null | undefined): boolean {
  return scope === "all" || buildingId === scope
}

export function scoped<T>(rows: T[], buildingOf: (row: T) => string | null | undefined, scope: StrataScope): T[] {
  return scope === "all" ? rows : rows.filter((r) => inScope(scope, buildingOf(r)))
}

/** Fines owed are red only when something is owed; $0 is nothing to worry about. */
export function finesTone(total: number): "destructive" | "default" {
  return total > 0 ? "destructive" : "default"
}

/**
 * The Queue tab's badge: the items in scope, once the queue has loaded. No
 * badge while loading, after a failure, or when nothing waits.
 */
export function queueBadge(
  items: { buildingId: string | null }[],
  scope: StrataScope,
  state: { isLoading: boolean; error: string | null },
): number | undefined {
  if (state.isLoading || state.error) return undefined
  const n = scoped(items, (i) => i.buildingId, scope).length
  return n > 0 ? n : undefined
}

/** Building detail keeps `visible` tabs on its row, so none sit off a phone's edge; the rest go under "More". */
export function splitDetailTabs<T>(tabs: readonly T[], visible: number): { shown: T[]; more: T[] } {
  return { shown: tabs.slice(0, visible), more: tabs.slice(visible) }
}
