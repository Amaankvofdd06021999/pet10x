import { describe, expect, it } from "vitest"
import { askStarters, DEFAULT_STARTERS } from "./ask-starters"

const NOW = new Date(2026, 11, 18, 12, 0, 0)

describe("askStarters", () => {
  it("falls back to the four general questions when no pet is chosen", () => {
    expect(askStarters(null, NOW)).toEqual(DEFAULT_STARTERS)
    expect(DEFAULT_STARTERS).toHaveLength(4)
  })

  it("leads with rabies when it is due within two months, in weeks", () => {
    const out = askStarters(
      { name: "Bruno", species: "dog", vaccinations: [{ name: "Rabies", expiresOn: "2027-01-15" }] },
      NOW,
    )
    expect(out[0]).toBe("Bruno's rabies is due in 4 weeks: what should I know?")
  })

  it("says days when rabies is due inside a fortnight, and overdue when it has lapsed", () => {
    const soon = askStarters(
      { name: "Bruno", species: "dog", vaccinations: [{ name: "Rabies 3yr", expiresOn: "2026-12-23" }] },
      NOW,
    )
    expect(soon[0]).toBe("Bruno's rabies is due in 5 days: what should I know?")
    const late = askStarters(
      { name: "Bruno", species: "dog", vaccinations: [{ name: "rabies", expiresOn: "2026-11-01" }] },
      NOW,
    )
    expect(late[0]).toBe("Bruno's rabies shot is overdue: what should I do?")
  })

  it("leaves rabies out when it is far off, missing, or another vaccine", () => {
    for (const vaccinations of [
      [{ name: "Rabies", expiresOn: "2028-01-01" }],
      [{ name: "Rabies", expiresOn: null }],
      [{ name: "DHPP", expiresOn: "2026-12-25" }],
      [],
    ]) {
      const out = askStarters({ name: "Bruno", species: "dog", vaccinations }, NOW)
      expect(out.join(" ")).not.toMatch(/rabies/i)
    }
  })

  it("asks about the pet's food by name", () => {
    const out = askStarters({ name: "Luna", species: "cat" }, NOW)
    expect(out).toContain("Is Luna's food a good choice for a cat?")
  })

  it("asks an age-specific question: puppy, adult and senior", () => {
    const puppy = askStarters({ name: "Pip", species: "dog", dob: "2026-06-01" }, NOW)
    expect(puppy).toContain("What does Pip need in the first year?")
    const adult = askStarters({ name: "Max", species: "dog", dob: "2022-01-01" }, NOW)
    expect(adult).toContain("How often should Max see a vet?")
    const senior = askStarters({ name: "Old Tom", species: "cat", dob: "2014-01-01" }, NOW)
    expect(senior).toContain("What should I watch for as Old Tom gets older?")
  })

  it("never returns more than four, never repeats, and never says undefined", () => {
    const out = askStarters(
      { name: "Bruno", species: "dog", dob: "2015-01-01", vaccinations: [{ name: "Rabies", expiresOn: "2027-01-15" }] },
      NOW,
    )
    expect(out.length).toBe(4)
    expect(new Set(out).size).toBe(out.length)
    expect(out.join(" ")).not.toMatch(/undefined|null|NaN/)
  })

  it("tops up with general questions when the pet has no birthday", () => {
    const out = askStarters({ name: "Kiwi", species: "bird" }, NOW)
    expect(out.length).toBe(4)
    expect(out).toContain("What are early signs of dental disease?")
    expect(out.join(" ")).not.toMatch(/undefined|null|NaN/)
  })
})
