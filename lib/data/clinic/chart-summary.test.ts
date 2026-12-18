import { describe, it, expect } from "vitest"
import { chartSummary } from "./chart-summary"

const NOW = new Date("2026-12-18T18:00:00Z")

describe("chartSummary", () => {
  it("picks the latest visit, whatever order the list is in", () => {
    const s = chartSummary({
      now: NOW,
      visits: [
        { visitedOn: "2026-03-01", reason: "Dental" },
        { visitedOn: "2026-11-02", reason: "Limp" },
      ],
      vaccines: [],
      appointments: [],
    })
    expect(s.lastVisit).toEqual({ on: "2026-11-02", reason: "Limp" })
  })

  it("lists vaccines overdue or due within 30 days, soonest first", () => {
    const s = chartSummary({
      now: NOW,
      visits: [],
      vaccines: [
        { name: "Rabies", expiresOn: "2027-06-01" },
        { name: "DHPP", expiresOn: "2027-01-05" },
        { name: "Lepto", expiresOn: "2026-12-01" },
        { name: "Bordetella", expiresOn: null },
      ],
      appointments: [],
    })
    expect(s.vaccinesDue.map((v) => v.name)).toEqual(["Lepto", "DHPP"])
  })

  it("only counts the latest dose of each vaccine", () => {
    const s = chartSummary({
      now: NOW,
      visits: [],
      vaccines: [
        { name: "Rabies", expiresOn: "2026-11-01", givenOn: "2025-11-01" },
        { name: "Rabies", expiresOn: "2027-11-01", givenOn: "2026-11-01" },
      ],
      appointments: [],
    })
    expect(s.vaccinesDue).toEqual([])
  })

  it("finds the next appointment still to happen", () => {
    const s = chartSummary({
      now: NOW,
      visits: [],
      vaccines: [],
      appointments: [
        { startsAt: "2027-02-01T17:00:00Z", status: "booked", typeName: "Recheck" },
        { startsAt: "2026-12-20T17:00:00Z", status: "booked", typeName: "Vaccines" },
        { startsAt: "2026-12-19T17:00:00Z", status: "cancelled", typeName: "Old" },
        { startsAt: "2026-11-19T17:00:00Z", status: "completed", typeName: "Past" },
      ],
    })
    expect(s.nextAppointment).toEqual({ startsAt: "2026-12-20T17:00:00Z", typeName: "Vaccines" })
  })

  it("is empty for a new chart", () => {
    expect(chartSummary({ now: NOW, visits: [], vaccines: [], appointments: [] })).toEqual({
      lastVisit: null,
      vaccinesDue: [],
      nextAppointment: null,
    })
  })
})
