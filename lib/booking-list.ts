/**
 * My bookings is one list: groomers and walkers from the service catalog, and
 * vet visits from the same read My vets uses. These are the two rules that
 * merge them. Pure, so vitest can reach them.
 */

/** Vet visit statuses that are still to happen or under way. Anything else — including a status this file has not been taught — is Past. */
const UPCOMING_VET = new Set(["requested", "booked", "checked_in", "arrived", "in_progress", "ready"])

export function isVetVisitUpcoming(status: string): boolean {
  return UPCOMING_VET.has(status)
}

function time(at: string | null): number | null {
  if (!at) return null
  const t = new Date(at).getTime()
  return Number.isNaN(t) ? null : t
}

/**
 * Upcoming reads soonest first; Past reads most recent first. Anything without
 * a usable date goes last, in the order it came. Returns a new array.
 */
export function orderForTab<T extends { at: string | null }>(items: T[], tab: "upcoming" | "past"): T[] {
  return items
    .map((item, index) => ({ item, index, t: time(item.at) }))
    .sort((a, b) => {
      if (a.t === null || b.t === null) {
        if (a.t === null && b.t === null) return a.index - b.index
        return a.t === null ? 1 : -1
      }
      return (tab === "upcoming" ? a.t - b.t : b.t - a.t) || a.index - b.index
    })
    .map(({ item }) => item)
}
