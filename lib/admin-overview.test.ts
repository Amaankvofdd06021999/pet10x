import { describe, expect, it } from "vitest"
import { adminBadge, adminWaiting, approveGate, matchesName, rulesImpactSentence } from "./admin-overview"

describe("adminWaiting", () => {
  it("counts businesses awaiting review and new city reports", () => {
    const businesses = [
      { tier: "registered" as const, openRequest: null },
      { tier: "listed" as const, openRequest: { id: "r1" } },
      { tier: "listed" as const, openRequest: null },
      { tier: "verified" as const, openRequest: null },
    ]
    const reports = [{ status: "submitted" }, { status: "acknowledged" }, { status: "submitted" }, { status: "closed" }]
    expect(adminWaiting(businesses, reports)).toEqual({ businesses: 2, reports: 2 })
  })

  it("is zero for empty lists", () => {
    expect(adminWaiting([], [])).toEqual({ businesses: 0, reports: 0 })
  })
})

describe("adminBadge", () => {
  it("shows a settled, positive count", () => {
    expect(adminBadge(3, { isLoading: false, error: null })).toBe(3)
  })

  it("shows nothing while loading, after a failure, at zero or for a non-number", () => {
    expect(adminBadge(3, { isLoading: true, error: null })).toBeUndefined()
    expect(adminBadge(3, { isLoading: false, error: "nope" })).toBeUndefined()
    expect(adminBadge(0, { isLoading: false, error: null })).toBeUndefined()
    expect(adminBadge(Number.NaN, { isLoading: false, error: null })).toBeUndefined()
  })
})

describe("matchesName", () => {
  it("matches any part of the name, ignoring case and outer spaces", () => {
    expect(matchesName("  harbour ", "Harbour View Tower")).toBe(true)
    expect(matchesName("VIEW", "Harbour View Tower")).toBe(true)
    expect(matchesName("park", "Harbour View Tower")).toBe(false)
  })

  it("lets everything through when nothing is typed", () => {
    expect(matchesName("", "Anything")).toBe(true)
    expect(matchesName("   ", "Anything")).toBe(true)
  })
})

describe("approveGate", () => {
  it("asks first when no licence is uploaded", () => {
    expect(approveGate({ attached: false, viewable: false, opened: false })).toBe("confirm-no-document")
  })

  it("asks first when a document is attached but this console can't open it", () => {
    expect(approveGate({ attached: true, viewable: false, opened: false })).toBe("confirm-unopenable")
  })

  it("holds Approve until a viewable document has been opened", () => {
    expect(approveGate({ attached: true, viewable: true, opened: false })).toBe("open-first")
    expect(approveGate({ attached: true, viewable: true, opened: true })).toBe("ready")
  })
})

describe("rulesImpactSentence", () => {
  it("names the pets a change breaks, and any it brings into compliance", () => {
    expect(rulesImpactSentence({ breaks: 1, heals: 0 })).toBe("Saving makes 1 currently-compliant pet non-compliant.")
    expect(rulesImpactSentence({ breaks: 3, heals: 2 })).toBe(
      "Saving makes 3 currently-compliant pets non-compliant, and brings 2 into compliance.",
    )
  })

  it("says so when nothing breaks", () => {
    expect(rulesImpactSentence({ breaks: 0, heals: 1 })).toBe("Saving brings 1 pet into compliance. No pets are broken.")
    expect(rulesImpactSentence({ breaks: 0, heals: 0 })).toBe("No pet's compliance changes under these rules.")
  })
})
