import { describe, expect, it } from "vitest"
import { visibleNeedsYou, NEEDS_YOU_MAX, type NeedsYouItem } from "./needs-you"

const item = (id: string, priority?: number): NeedsYouItem => ({ id, label: id, priority })

/** The "Needs you" list shows the few most urgent things, never a wall. */
describe("visibleNeedsYou", () => {
  it("shows five and counts the rest", () => {
    const items = ["a", "b", "c", "d", "e", "f", "g"].map((id) => item(id))
    const { shown, hidden } = visibleNeedsYou(items)
    expect(NEEDS_YOU_MAX).toBe(5)
    expect(shown.map((i) => i.id)).toEqual(["a", "b", "c", "d", "e"])
    expect(hidden).toBe(2)
  })

  it("puts lower priority numbers first and keeps ties in order", () => {
    const { shown } = visibleNeedsYou([item("late"), item("x", 50), item("urgent", 0), item("y", 50)])
    expect(shown.map((i) => i.id)).toEqual(["urgent", "x", "y", "late"])
  })

  it("nothing waiting is an empty list, not a zero count", () => {
    expect(visibleNeedsYou([])).toEqual({ shown: [], hidden: 0 })
  })

  it("respects a smaller limit", () => {
    const { shown, hidden } = visibleNeedsYou([item("a"), item("b"), item("c")], 2)
    expect(shown).toHaveLength(2)
    expect(hidden).toBe(1)
  })
})
