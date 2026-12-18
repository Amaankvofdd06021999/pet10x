import { describe, expect, it } from "vitest"
import { linkForPet } from "./pet-owner-link"

const pets = [
  { id: "p1", ownerId: "o1", buildingId: "b1" },
  { id: "p2", ownerId: "o2", buildingId: "b1" },
]
const links = [
  { linkId: "l-other", profileId: "o1", buildingId: "b2", status: "approved" as const },
  { linkId: "l1", profileId: "o1", buildingId: "b1", status: "approved" as const },
  { linkId: "l2", profileId: "o2", buildingId: "b1", status: "pending" as const },
]

describe("linkForPet", () => {
  it("finds the owner's link in the pet's own building", () => {
    expect(linkForPet("p1", pets, links)?.linkId).toBe("l1")
  })
  it("a pending link still counts: the owner is asked while they wait", () => {
    expect(linkForPet("p2", pets, links)?.linkId).toBe("l2")
  })
  it("is null for an unknown pet or an owner with no link there", () => {
    expect(linkForPet("nope", pets, links)).toBeNull()
    expect(linkForPet("p1", pets, links.slice(0, 1))).toBeNull()
  })
})
