/**
 * What is waiting on a building manager, as counts: the "Needs you" list on the
 * dashboard and the badges on the tab bar and sidebar are both read from here,
 * so the two can never disagree.
 *
 * Pure on purpose. The counts come from the same queries the Approvals,
 * Residents and Violations screens already run (`manager-queue-live.ts`); this
 * only decides what to say about them.
 */
import type { NeedsYouItem } from "@/lib/needs-you"
import { approvalsState, type ApprovalsTabId } from "./approvals-view"

export const QUEUE_KEYS = ["registrations", "documents", "accommodations", "incidents", "residents", "appeals"] as const
export type QueueKey = (typeof QUEUE_KEYS)[number]

export type QueueCounts = Record<QueueKey, number> & {
  /** True until every queue has answered once. */
  loading: boolean
  /** Queues whose read failed with nothing to show. Their counts are unknown, not zero. */
  failed: QueueKey[]
}

type Query<T> = { data: T[]; isLoading: boolean; error: string | null }

/**
 * Counts from the screens' own queries. A queue that has rows keeps counting
 * them through a refetch (and through a failed refresh), the same rule the
 * Approvals tabs follow, so a badge does not blink out every time a decision
 * reloads its list.
 */
export function queueCounts(q: {
  registrations: Query<unknown>
  documents: Query<unknown>
  accommodations: Query<unknown>
  incidents: Query<unknown>
  residents: Query<{ status: string }>
  violations: Query<{ openDispute: unknown }>
}): QueueCounts {
  const counts: QueueCounts = {
    registrations: q.registrations.data.length,
    documents: q.documents.data.length,
    accommodations: q.accommodations.data.length,
    incidents: q.incidents.data.length,
    residents: q.residents.data.filter((r) => r.status === "pending").length,
    appeals: q.violations.data.filter((v) => v.openDispute).length,
    loading: false,
    failed: [],
  }
  const source: Record<QueueKey, Query<unknown>> = {
    registrations: q.registrations,
    documents: q.documents,
    accommodations: q.accommodations,
    incidents: q.incidents,
    residents: q.residents,
    appeals: q.violations,
  }
  for (const key of QUEUE_KEYS) {
    const state = approvalsState(source[key])
    if (state === "loading") counts.loading = true
    if (state === "error") counts.failed.push(key)
  }
  return counts
}

/** Where a "Needs you" row goes: a screen, and for Approvals the tab. */
export type QueueTarget = { screen: "approvals"; tab: ApprovalsTabId } | { screen: "residents" | "violations" | "incidents" }

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/* Appeals first: an open appeal is the one thing that stops a case moving. */
const QUEUE_ROWS: {
  key: QueueKey
  priority: number
  label: (n: number) => string
  detail: string
  target: QueueTarget
}[] = [
  {
    key: "appeals",
    priority: 0,
    label: (n) => plural(n, "appeal needs a decision", "appeals need a decision"),
    detail: "Nothing else can happen on the case until you decide.",
    target: { screen: "violations" },
  },
  {
    key: "registrations",
    priority: 1,
    label: (n) => plural(n, "pet registration", "pet registrations"),
    detail: "Waiting for approval",
    target: { screen: "approvals", tab: "registrations" },
  },
  {
    key: "residents",
    priority: 2,
    label: (n) => plural(n, "resident waiting to join", "residents waiting to join"),
    detail: "Approve or deny their request",
    target: { screen: "residents" },
  },
  {
    key: "documents",
    priority: 3,
    label: (n) => plural(n, "document to review", "documents to review"),
    detail: "New uploads and expiring records",
    target: { screen: "approvals", tab: "documents" },
  },
  {
    key: "accommodations",
    priority: 4,
    label: (n) => plural(n, "assistance-animal request", "assistance-animal requests"),
    detail: "Waiting for a decision",
    target: { screen: "approvals", tab: "accommodations" },
  },
  {
    key: "incidents",
    priority: 5,
    label: (n) => plural(n, "open incident report", "open incident reports"),
    detail: "Reported by residents or anyone with your building code",
    target: { screen: "incidents" },
  },
]

/**
 * The dashboard's "Needs you" rows. Empty while loading, so the list shows
 * its skeleton instead of a false "nothing waiting"; a queue that failed is
 * left out rather than shown as zero.
 */
export function queueItems(counts: QueueCounts, open: (target: QueueTarget) => void): NeedsYouItem[] {
  if (counts.loading) return []
  return QUEUE_ROWS.filter((r) => counts[r.key] > 0 && !counts.failed.includes(r.key)).map((r) => ({
    id: r.key,
    label: r.label(counts[r.key]),
    detail: r.detail,
    state: "needs-review" as const,
    priority: r.priority,
    onOpen: () => open(r.target),
  }))
}

const APPROVALS_QUEUES: QueueKey[] = ["registrations", "documents", "accommodations", "incidents"]

/**
 * The counts on the manager's tabs. No badge at all while loading, for a
 * queue that failed, or for zero: a "0" or a short sum would be a claim the
 * app cannot stand behind.
 */
export function navBadges(counts: QueueCounts): Partial<Record<"approvals" | "residents" | "violations", number>> {
  if (counts.loading) return {}
  const known = (keys: QueueKey[]) => keys.every((k) => !counts.failed.includes(k))
  const badges: Partial<Record<"approvals" | "residents" | "violations", number>> = {}
  const approvals = APPROVALS_QUEUES.reduce((sum, k) => sum + counts[k], 0)
  if (known(APPROVALS_QUEUES) && approvals > 0) badges.approvals = approvals
  if (known(["residents"]) && counts.residents > 0) badges.residents = counts.residents
  if (known(["appeals"]) && counts.appeals > 0) badges.violations = counts.appeals
  return badges
}
