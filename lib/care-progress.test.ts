import { describe, expect, it } from "vitest"
import { goalProgress } from "./care-progress"

describe("goalProgress", () => {
  it("counts every entry of a type toward that type's only goal, whatever its label", () => {
    const r = goalProgress(
      [
        { type: "food", label: "Kibble", amount: 120 },
        { type: "food", label: "Food", amount: 60 },
      ],
      [{ type: "food", name: "Breakfast", target: 240 }],
    )
    expect(r).toEqual([{ type: "food", name: "Breakfast", done: 180, target: 240 }])
  })

  it("sends entries to the goal whose name matches the label, ignoring case and spaces", () => {
    const r = goalProgress(
      [
        { type: "medicine", label: " thyroid ", amount: 1 },
        { type: "medicine", label: "Gabapentin", amount: 2 },
      ],
      [
        { type: "medicine", name: "Gabapentin", target: 2 },
        { type: "medicine", name: "Thyroid", target: 1 },
      ],
    )
    expect(r.map((g) => [g.name, g.done])).toEqual([
      ["Gabapentin", 2],
      ["Thyroid", 1],
    ])
  })

  it("puts an entry that matches no goal on the type's first goal", () => {
    const r = goalProgress(
      [
        { type: "treat", label: "Chew", amount: 1 },
        { type: "treat", label: "Biscuit", amount: 2 },
      ],
      [
        { type: "treat", name: "Biscuit", target: 3 },
        { type: "treat", name: "Dental stick", target: 1 },
      ],
    )
    expect(r.map((g) => [g.name, g.done])).toEqual([
      ["Biscuit", 3],
      ["Dental stick", 0],
    ])
  })

  it("keeps types apart, and ignores entries for a type with no goal", () => {
    const r = goalProgress(
      [
        { type: "food", label: "Food", amount: 1 },
        { type: "walk", label: "Walk", amount: 30 },
        { type: "water", label: "Water", amount: 5 },
      ],
      [
        { type: "walk", name: "Walk", target: 60 },
        { type: "food", name: "Food", target: 2 },
      ],
    )
    expect(r).toEqual([
      { type: "walk", name: "Walk", done: 30, target: 60 },
      { type: "food", name: "Food", done: 1, target: 2 },
    ])
  })

  it("adds to the totals Home sums: the goals' done add up to everything logged", () => {
    const entries = [
      { type: "food", label: "Wet", amount: 1 },
      { type: "food", label: "Dry", amount: 0.5 },
      { type: "food", label: "Topper", amount: 0.25 },
    ]
    const r = goalProgress(entries, [
      { type: "food", name: "Dry", target: 1 },
      { type: "food", name: "Wet", target: 2 },
    ])
    expect(r.reduce((s, g) => s + g.done, 0)).toBe(1.75)
  })

  it("is empty with no goals", () => {
    expect(goalProgress([{ type: "food", label: "Food", amount: 1 }], [])).toEqual([])
  })
})
