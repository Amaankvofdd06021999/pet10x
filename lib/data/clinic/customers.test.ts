import { describe, it, expect } from "vitest"
import {
  searchTerm, customerSearchFilter, patientSearchFilter, matchingPatients,
  type ClinicCustomer,
} from "./customers"

function customer(over: Partial<ClinicCustomer>): ClinicCustomer {
  return {
    id: "c1",
    firstName: "Jane",
    lastName: "Whitfield",
    fullName: "Jane Whitfield",
    email: "jane@example.com",
    phone: "(604) 555-1234",
    city: null,
    alertNote: null,
    serviceReminders: true,
    isLinked: false,
    profileId: null,
    patientCount: 2,
    patients: [
      { id: "p1", name: "Rex", species: "dog", breed: null, dob: null, isDeceased: false, isLinked: true, petId: "pet-1", microchip: "985112003344556" },
      { id: "p2", name: "Mittens", species: "cat", breed: null, dob: null, isDeceased: false, isLinked: false, petId: null, microchip: null },
    ],
    ...over,
  }
}

describe("searchTerm", () => {
  it("keeps letters, digits and the punctuation names, emails and phones use", () => {
    expect(searchTerm("  O'Neil-Smith  ")).toBe("O'Neil-Smith")
    expect(searchTerm("jane@example.com")).toBe("jane@example.com")
    expect(searchTerm("+1 604")).toBe("+1 604")
  })

  it("drops what would break the filter: commas, brackets, percent signs, quotes", () => {
    expect(searchTerm('Rex,(x)%"*')).toBe("Rex x")
  })
})

describe("customerSearchFilter", () => {
  it("matches owner name, phone and email", () => {
    const f = customerSearchFilter("whit", [])
    expect(f).toContain("first_name.ilike.%whit%")
    expect(f).toContain("last_name.ilike.%whit%")
    expect(f).toContain("phone.ilike.%whit%")
    expect(f).toContain("email.ilike.%whit%")
    expect(f).not.toContain("id.in")
  })

  it("also takes the owners of any pet that matched by name or chip", () => {
    expect(customerSearchFilter("rex", ["c1", "c2"])).toContain("id.in.(c1,c2)")
  })

  it("matches a full name across first and last name", () => {
    expect(customerSearchFilter("Jane Whitfield", [])).toContain(
      "and(first_name.ilike.%Jane%,last_name.ilike.%Whitfield%)",
    )
  })

  it("matches a phone number however it was typed in", () => {
    expect(customerSearchFilter("604 555 1234", [])).toContain("phone.ilike.%6%0%4%5%5%5%1%2%3%4%")
  })
})

describe("patientSearchFilter", () => {
  it("matches pet name and microchip", () => {
    const f = patientSearchFilter("9851")
    expect(f).toContain("name.ilike.%9851%")
    expect(f).toContain("microchip.ilike.%9851%")
  })
})

describe("matchingPatients", () => {
  const list = [customer({})]

  it("finds a pet by its name, without its housemates", () => {
    expect(matchingPatients(list, "rex").map((p) => p.id)).toEqual(["p1"])
  })

  it("finds a pet by microchip", () => {
    expect(matchingPatients(list, "985112").map((p) => p.id)).toEqual(["p1"])
  })

  it("an owner match brings every animal in the household", () => {
    expect(matchingPatients(list, "whitfield").map((p) => p.id)).toEqual(["p1", "p2"])
    expect(matchingPatients(list, "jane@example").map((p) => p.id)).toEqual(["p1", "p2"])
  })

  it("an owner's phone matches however it was typed", () => {
    expect(matchingPatients(list, "6045551234").map((p) => p.id)).toEqual(["p1", "p2"])
  })

  it("carries the owner and the Pet10x pet id with each match", () => {
    const [rex] = matchingPatients(list, "rex")
    expect(rex).toMatchObject({ customerName: "Jane Whitfield", customerPhone: "(604) 555-1234", petId: "pet-1" })
  })

  it("an empty search matches nothing", () => {
    expect(matchingPatients(list, "  ")).toEqual([])
  })
})
