import { describe, expect, it } from "vitest"
import {
  BOOKING_SEGMENTS,
  awaitingReply,
  dashboardTasks,
  replyMeta,
  requestBadge,
  segmentOf,
} from "./business-bookings"
import type { BookingStatus } from "./bookings"

const NOW = Date.parse("2026-12-18T12:00:00Z")
const hoursAgo = (h: number) => new Date(NOW - h * 3_600_000).toISOString()

function booking(id: string, status: BookingStatus, createdHoursAgo = 1) {
  return {
    id,
    status,
    createdAt: hoursAgo(createdHoursAgo),
    amountCents: 5000,
    currency: "cad",
    customerName: "Sam",
    petName: "Rex",
    serviceName: "Walk",
  }
}

describe("booking segments", () => {
  it("files completed, unpaid jobs under To collect, not History", () => {
    expect(segmentOf("completed")).toBe("collect")
    expect(segmentOf("paid")).toBe("history")
    expect(BOOKING_SEGMENTS.find((s) => s.id === "collect")?.label).toBe("To collect")
    expect(BOOKING_SEGMENTS.find((s) => s.id === "history")?.statuses).not.toContain("completed")
  })

  it("puts every status in exactly one segment", () => {
    const all: BookingStatus[] = ["requested", "confirmed", "in_progress", "completed", "paid", "declined", "cancelled"]
    for (const s of all) {
      expect(BOOKING_SEGMENTS.filter((seg) => seg.statuses.includes(s))).toHaveLength(1)
    }
  })
})

describe("replyMeta", () => {
  it("says the target in words, and Overdue once it has passed", () => {
    expect(replyMeta(1)).toBe("Reply within 4 hours")
    expect(replyMeta(4)).toBe("Reply within 4 hours")
    expect(replyMeta(4.5)).toBe("Overdue")
  })
})

describe("requestBadge", () => {
  const list = [booking("a", "requested"), booking("b", "requested"), booking("c", "confirmed")]

  it("counts open requests once loaded", () => {
    expect(requestBadge(list, { isLoading: false, error: null })).toBe(2)
  })

  it("shows nothing while loading, after a failure, or with no requests", () => {
    expect(requestBadge(list, { isLoading: true, error: null })).toBeUndefined()
    expect(requestBadge(list, { isLoading: false, error: "x" })).toBeUndefined()
    expect(requestBadge([booking("c", "confirmed")], { isLoading: false, error: null })).toBeUndefined()
  })
})

describe("awaitingReply", () => {
  it("keeps reviews with no reply", () => {
    const reviews = [
      { id: "1", ownerReply: null },
      { id: "2", ownerReply: "Thanks!" },
      { id: "3", ownerReply: null },
    ]
    expect(awaitingReply(reviews).map((r) => r.id)).toEqual(["1", "3"])
  })
})

describe("dashboardTasks", () => {
  it("lists overdue requests first, then requests, payments and reviews", () => {
    const tasks = dashboardTasks(
      [booking("new", "requested", 1), booking("old", "requested", 6), booking("done", "completed"), booking("x", "paid")],
      [
        { id: "r1", ownerReply: null, rating: 5, authorName: "Ana", comment: null },
        { id: "r2", ownerReply: "Thanks", rating: 4, authorName: "Bo", comment: "Good" },
      ],
      NOW,
    )
    const ordered = [...tasks].sort((a, b) => a.priority - b.priority)
    expect(ordered.map((t) => t.id)).toEqual(["request:old", "request:new", "payment:done", "review:r1"])
    expect(tasks.find((t) => t.id === "request:old")).toMatchObject({ kind: "request", bookingId: "old", meta: "Overdue" })
    expect(tasks.find((t) => t.id === "request:new")?.meta).toBe("Reply within 4 hours")
    expect(tasks.find((t) => t.id === "payment:done")).toMatchObject({ kind: "payment", bookingId: "done" })
  })

  it("within one priority, the request waiting longest comes first", () => {
    // The list arrives newest first; both are fresh (priority 1).
    const tasks = dashboardTasks([booking("newer", "requested", 1), booking("older", "requested", 3)], [], NOW)
    const ordered = [...tasks].sort((a, b) => a.priority - b.priority)
    expect(ordered.map((t) => t.id)).toEqual(["request:older", "request:newer"])
  })

  it("is empty when nothing waits", () => {
    expect(dashboardTasks([booking("x", "paid")], [], NOW)).toEqual([])
  })
})
