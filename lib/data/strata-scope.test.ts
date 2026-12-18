import { describe, expect, it } from "vitest"
import { finesTone, inScope, queueBadge, scoped, splitDetailTabs } from "./strata-scope"

const rows = [
  { id: "a", buildingId: "b1" },
  { id: "b", buildingId: "b2" },
  { id: "c", buildingId: null },
]

describe("inScope / scoped", () => {
  it("keeps everything for the whole portfolio", () => {
    expect(inScope("all", "b1")).toBe(true)
    expect(inScope("all", null)).toBe(true)
    expect(scoped(rows, (r) => r.buildingId, "all")).toHaveLength(3)
  })

  it("keeps one building's rows when one is picked", () => {
    expect(inScope("b1", "b1")).toBe(true)
    expect(inScope("b1", "b2")).toBe(false)
    expect(inScope("b1", null)).toBe(false)
    expect(scoped(rows, (r) => r.buildingId, "b2").map((r) => r.id)).toEqual(["b"])
  })
})

describe("finesTone", () => {
  it("is neutral at nothing owed and red otherwise", () => {
    expect(finesTone(0)).toBe("default")
    expect(finesTone(-0)).toBe("default")
    expect(finesTone(25)).toBe("destructive")
  })
})

describe("queueBadge", () => {
  it("counts the queue in scope once it has loaded", () => {
    expect(queueBadge(rows, "all", { isLoading: false, error: null })).toBe(3)
    expect(queueBadge(rows, "b1", { isLoading: false, error: null })).toBe(1)
  })

  it("shows nothing while loading, after a failure, or when empty", () => {
    expect(queueBadge(rows, "all", { isLoading: true, error: null })).toBeUndefined()
    expect(queueBadge(rows, "all", { isLoading: false, error: "x" })).toBeUndefined()
    expect(queueBadge([], "all", { isLoading: false, error: null })).toBeUndefined()
  })
})

describe("splitDetailTabs", () => {
  const tabs = [
    { id: "work" },
    { id: "residents" },
    { id: "violations" },
    { id: "bylaws" },
    { id: "emergency" },
    { id: "municipal" },
  ]

  it("keeps four on the row and the rest under More", () => {
    const { shown, more } = splitDetailTabs(tabs, 4)
    expect(shown.map((t) => t.id)).toEqual(["work", "residents", "violations", "bylaws"])
    expect(more.map((t) => t.id)).toEqual(["emergency", "municipal"])
  })

  it("has nothing under More when every tab fits", () => {
    expect(splitDetailTabs(tabs.slice(0, 3), 4).more).toEqual([])
  })
})
