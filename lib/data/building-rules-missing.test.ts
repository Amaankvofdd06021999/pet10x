import { describe, expect, it } from "vitest"
import type { Gap } from "./completeness"
import { missingByPet, unmetFirst } from "./building-rules-missing"

const rabies = { key: "require_rabies", label: "Rabies vaccination" }
const license = { key: "require_license", label: "Municipal licence" }
const limit = { key: "max_pets_per_unit", label: "Up to 2 pets per unit" }
const insurance = { key: "require_insurance", label: "Liability insurance" }

const rex = { id: "rex", name: "Rex" }
const bruno = { id: "bruno", name: "Bruno" }

function gap(kind: string, petId: string): Gap {
  return { key: `${kind}:${petId}`, label: kind, target: { screen: "pet-profile" as Gap["target"]["screen"], id: petId } }
}

describe("missingByPet", () => {
  it("counts each pet's unmet requirements and points at the first one to fix", () => {
    const gaps = [gap("municipal_license", "rex"), gap("rabies", "rex")]
    const out = missingByPet([rabies, license, limit], [rex, bruno], gaps)
    expect(out).toHaveLength(1)
    expect(out[0].pet).toBe(rex)
    expect(out[0].count).toBe(2)
    // The first in the list the screen shows, not the first gap computed.
    expect(out[0].first.key).toBe("rabies:rex")
  })

  it("lists every pet that is missing something, in the order the pets came", () => {
    const gaps = [gap("liability_insurance", "bruno"), gap("rabies", "rex")]
    const out = missingByPet([rabies, insurance], [rex, bruno], gaps)
    expect(out.map((m) => [m.pet.name, m.count])).toEqual([
      ["Rex", 1],
      ["Bruno", 1],
    ])
  })

  it("is empty when nothing is missing", () => {
    expect(missingByPet([rabies, license], [rex], [])).toEqual([])
    expect(missingByPet([], [rex], [gap("rabies", "rex")])).toEqual([])
  })
})

describe("unmetFirst", () => {
  it("moves requirements some pet does not meet to the top, keeping each group's order", () => {
    const gaps = [gap("liability_insurance", "rex")]
    expect(unmetFirst([rabies, limit, insurance, license], [rex], gaps).map((r) => r.key)).toEqual([
      "require_insurance",
      "require_rabies",
      "max_pets_per_unit",
      "require_license",
    ])
  })

  it("leaves the order alone when every requirement is met", () => {
    expect(unmetFirst([rabies, license], [rex], [])).toEqual([rabies, license])
  })
})
