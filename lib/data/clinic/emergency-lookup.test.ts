import { describe, it, expect } from "vitest"
import { readLookupInput, emergencyAccessNote } from "./emergency-lookup"

describe("readLookupInput", () => {
  it("takes a Pet10x pet id read from a tag as it is", () => {
    expect(readLookupInput(" 3f2b8a8e-1c2d-4e5f-8a9b-0c1d2e3f4a5b ")).toEqual({
      kind: "pet-id",
      petId: "3f2b8a8e-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
    })
  })

  it("recognises a desk code", () => {
    expect(readLookupInput("a7k2qm")).toEqual({ kind: "desk-code", code: "A7K2QM" })
  })

  it("searches for anything else: a chip, a phone, a name", () => {
    expect(readLookupInput("985112003344556")).toEqual({ kind: "search", term: "985112003344556" })
    expect(readLookupInput("604 555 1234")).toEqual({ kind: "search", term: "604 555 1234" })
    expect(readLookupInput("Charlie")).toEqual({ kind: "search", term: "Charlie" })
  })

  it("needs at least two characters to search", () => {
    expect(readLookupInput(" ")).toEqual({ kind: "empty" })
    expect(readLookupInput("R")).toEqual({ kind: "empty" })
  })
})

describe("emergencyAccessNote", () => {
  it("says nothing to someone who can open records", () => {
    expect(emergencyAccessNote("veterinarian", "verified")).toBeNull()
    expect(emergencyAccessNote("nurse", "verified")).toBeNull()
  })

  it("tells reception and managers who can", () => {
    expect(emergencyAccessNote("reception", "verified")).toMatch(/veterinarian or nurse/)
    expect(emergencyAccessNote("manager", "verified")).toMatch(/veterinarian or nurse/)
  })

  it("tells a clinician at an unverified practice what is missing", () => {
    expect(emergencyAccessNote("veterinarian", "listed")).toMatch(/verified/)
  })
})
