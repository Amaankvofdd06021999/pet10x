import { describe, expect, it } from "vitest"
import { navBadges, queueCounts, queueItems, type QueueCounts } from "./manager-queue"

const zero: QueueCounts = {
  registrations: 0,
  documents: 0,
  accommodations: 0,
  incidents: 0,
  residents: 0,
  appeals: 0,
  loading: false,
  failed: [],
}

const noop = () => {}

describe("queueItems", () => {
  it("leaves out queues with nothing in them", () => {
    expect(queueItems(zero, noop)).toEqual([])
    const items = queueItems({ ...zero, registrations: 3, incidents: 4 }, noop)
    expect(items.map((i) => i.id)).toEqual(["registrations", "incidents"])
    expect(items[0].label).toBe("3 pet registrations")
  })

  it("puts appeals first: an open appeal stops its case moving", () => {
    const items = queueItems({ ...zero, registrations: 2, appeals: 1 }, noop)
    const appeal = items.find((i) => i.id === "appeals")
    expect(appeal?.priority).toBe(0)
    expect(appeal?.label).toBe("1 appeal needs a decision")
  })

  it("says nothing about a queue that failed to load", () => {
    expect(queueItems({ ...zero, documents: 2, failed: ["documents"] }, noop)).toEqual([])
  })

  it("is empty while loading, so the list shows its skeleton and not a false all-clear", () => {
    expect(queueItems({ ...zero, residents: 2, loading: true }, noop)).toEqual([])
  })

  it("opens the place the work is", () => {
    const opened: unknown[] = []
    const items = queueItems({ ...zero, documents: 1, appeals: 1 }, (t) => opened.push(t))
    items.forEach((i) => i.onOpen?.())
    expect(opened).toEqual([{ screen: "violations" }, { screen: "approvals", tab: "documents" }])
  })
})

describe("navBadges", () => {
  it("adds the four approvals queues, and badges residents and violations on their own", () => {
    expect(
      navBadges({ ...zero, registrations: 1, documents: 2, accommodations: 3, incidents: 4, residents: 5, appeals: 6 }),
    ).toEqual({ approvals: 10, residents: 5, violations: 6 })
  })

  it("shows no badge rather than a zero", () => {
    expect(navBadges(zero)).toEqual({})
  })

  it("shows no badge while loading", () => {
    expect(navBadges({ ...zero, registrations: 2, loading: true })).toEqual({})
  })

  it("drops a badge whose sum includes a failed queue, never a short count", () => {
    expect(navBadges({ ...zero, registrations: 2, residents: 1, failed: ["documents"] })).toEqual({ residents: 1 })
  })
})

describe("queueCounts", () => {
  const ready = <T,>(data: T[]) => ({ data, isLoading: false, error: null })
  const base = {
    registrations: ready([1, 2]),
    documents: ready([1]),
    accommodations: ready([]),
    incidents: ready([1, 2, 3]),
    residents: ready([{ status: "pending" }, { status: "approved" }]),
    violations: ready([{ openDispute: {} }, { openDispute: null }]),
  }

  it("counts each list, pending residents only, and open appeals only", () => {
    expect(queueCounts(base)).toEqual({
      registrations: 2,
      documents: 1,
      accommodations: 0,
      incidents: 3,
      residents: 1,
      appeals: 1,
      loading: false,
      failed: [],
    })
  })

  it("is loading while any list has not answered yet", () => {
    expect(queueCounts({ ...base, documents: { data: [], isLoading: true, error: null } }).loading).toBe(true)
  })

  it("keeps the last count through a refetch", () => {
    const c = queueCounts({ ...base, incidents: { data: [1, 2], isLoading: true, error: null } })
    expect(c.loading).toBe(false)
    expect(c.incidents).toBe(2)
  })

  it("marks a list that failed with nothing to show", () => {
    expect(queueCounts({ ...base, accommodations: { data: [], isLoading: false, error: "x" } }).failed).toEqual([
      "accommodations",
    ])
  })
})
