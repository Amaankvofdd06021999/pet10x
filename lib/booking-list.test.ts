import { describe, expect, it } from "vitest"
import { isVetVisitUpcoming, orderForTab } from "./booking-list"

describe("isVetVisitUpcoming", () => {
  it("counts a visit that is still to happen or under way", () => {
    for (const s of ["requested", "booked", "checked_in", "arrived", "in_progress", "ready"]) {
      expect(isVetVisitUpcoming(s)).toBe(true)
    }
  })

  it("puts finished, called-off and unknown visits under Past", () => {
    for (const s of ["completed", "cancelled", "no_show", "", "constructor", "something_new"]) {
      expect(isVetVisitUpcoming(s)).toBe(false)
    }
  })
})

describe("orderForTab", () => {
  const items = [
    { id: "a", at: "2026-12-20T10:00:00Z" },
    { id: "b", at: null },
    { id: "c", at: "2026-12-19T10:00:00Z" },
    { id: "d", at: "2026-12-25T10:00:00Z" },
  ]

  it("puts the soonest first on Upcoming, undated last", () => {
    expect(orderForTab(items, "upcoming").map((i) => i.id)).toEqual(["c", "a", "d", "b"])
  })

  it("puts the most recent first on Past, undated last", () => {
    expect(orderForTab(items, "past").map((i) => i.id)).toEqual(["d", "a", "c", "b"])
  })

  it("keeps the order of undated items and leaves the input alone", () => {
    const undated = [
      { id: "x", at: null },
      { id: "y", at: "not a date" },
    ]
    expect(orderForTab(undated, "upcoming").map((i) => i.id)).toEqual(["x", "y"])
    const copy = [...items]
    orderForTab(items, "past")
    expect(items).toEqual(copy)
  })
})
