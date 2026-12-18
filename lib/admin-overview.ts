import { awaitingReview, type BusinessTier } from "@/lib/data/business-tier"

/**
 * What the admin console leads with: the two queues that wait on an admin —
 * businesses awaiting review and city reports nobody has looked at yet. The
 * same counts badge the Businesses and City reports tabs, so the overview and
 * the navigation never disagree.
 */
export function adminWaiting(
  businesses: { tier: BusinessTier; openRequest: unknown }[],
  reports: { status: string }[],
): { businesses: number; reports: number } {
  return {
    businesses: businesses.filter((b) => awaitingReview({ tier: b.tier, openRequest: b.openRequest != null })).length,
    reports: reports.filter((r) => r.status === "submitted").length,
  }
}

/**
 * A tab badge only once the count is real. While loading, after a failure, at
 * zero or for anything that isn't a number there is no badge at all — never a
 * "0" or a "NaN".
 */
export function adminBadge(count: number, state: { isLoading: boolean; error: string | null }): number | undefined {
  if (state.isLoading || state.error) return undefined
  return Number.isFinite(count) && count > 0 ? count : undefined
}

/** Client-side search by name: any part of it, case ignored. Nothing typed matches everything. */
export function matchesName(query: string, name: string): boolean {
  const q = query.trim().toLowerCase()
  return q === "" || name.toLowerCase().includes(q)
}

/**
 * Whether "Approve — verify" may run. Verifying a clinic opens shared medical
 * records to it, so the licence should have been looked at first:
 *
 *   - a document this console can open must be opened before Approve works;
 *   - with nothing uploaded, or a document this console has no way to open,
 *     Approve still works but asks first, saying so.
 */
export type ApproveGate = "ready" | "open-first" | "confirm-no-document" | "confirm-unopenable"

export function approveGate(doc: { attached: boolean; viewable: boolean; opened: boolean }): ApproveGate {
  if (!doc.attached) return "confirm-no-document"
  if (!doc.viewable) return "confirm-unopenable"
  return doc.opened ? "ready" : "open-first"
}

/**
 * The impact preview for a rule change, in the strata bylaw editor's words, so
 * an admin saving a building's rules reads the same sentence a manager does.
 */
export function rulesImpactSentence(impact: { breaks: number; heals: number }): string {
  const { breaks, heals } = impact
  if (breaks > 0) {
    return `Saving makes ${breaks} currently-compliant pet${breaks === 1 ? "" : "s"} non-compliant${
      heals > 0 ? `, and brings ${heals} into compliance` : ""
    }.`
  }
  if (heals > 0) return `Saving brings ${heals} pet${heals === 1 ? "" : "s"} into compliance. No pets are broken.`
  return "No pet's compliance changes under these rules."
}
