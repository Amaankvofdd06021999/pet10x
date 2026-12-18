import { describe, expect, it } from "vitest"
import { SERVICE_CHIPS, matchesServiceChip } from "./service-chips"

const biz = (category: string, tags: string[] = []) => ({ category, tags })

describe("matchesServiceChip", () => {
  it("offers All, Grooming, Walking, Sitting, Training and Vets, in that order", () => {
    expect(SERVICE_CHIPS.map((c) => c.label)).toEqual(["All", "Grooming", "Walking", "Sitting", "Training", "Vets"])
  })

  it("lets everything through on All", () => {
    for (const c of ["Veterinary", "Pet store", "Other", ""]) expect(matchesServiceChip("all", biz(c))).toBe(true)
  })

  it("matches the categories the signup form and the type registry both write", () => {
    expect(matchesServiceChip("grooming", biz("Grooming"))).toBe(true)
    expect(matchesServiceChip("grooming", biz("spa"))).toBe(true)
    expect(matchesServiceChip("grooming", biz("salon"))).toBe(true)
    expect(matchesServiceChip("walking", biz("Dog walking"))).toBe(true)
    expect(matchesServiceChip("walking", biz("walking"))).toBe(true)
    expect(matchesServiceChip("sitting", biz("sitting"))).toBe(true)
    expect(matchesServiceChip("sitting", biz("Boarding"))).toBe(true)
    expect(matchesServiceChip("sitting", biz("daycare"))).toBe(true)
    expect(matchesServiceChip("training", biz("Training"))).toBe(true)
    expect(matchesServiceChip("vets", biz("Veterinary"))).toBe(true)
    expect(matchesServiceChip("vets", biz("veterinary"))).toBe(true)
  })

  it("keeps a business out of a chip it is not", () => {
    expect(matchesServiceChip("vets", biz("Grooming"))).toBe(false)
    expect(matchesServiceChip("grooming", biz("Veterinary"))).toBe(false)
    expect(matchesServiceChip("walking", biz("Pet store"))).toBe(false)
    expect(matchesServiceChip("training", biz("Other"))).toBe(false)
  })

  it("also reads a business's tags", () => {
    expect(matchesServiceChip("walking", biz("Other", ["Dog walks", "Hikes"]))).toBe(true)
    expect(matchesServiceChip("training", biz("Other", ["puppy training"]))).toBe(true)
  })

  it("refuses an unknown chip rather than showing everything", () => {
    expect(matchesServiceChip("toString", biz("Grooming"))).toBe(false)
  })
})
