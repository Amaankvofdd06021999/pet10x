import { describe, it, expect } from "vitest"
import { arrivingNext, badgeCount } from "./today-board"
import type { Appointment, AppointmentStatus } from "./schedule"

const TZ = "America/Vancouver"

function appt(id: string, startsAt: string, status: AppointmentStatus = "booked"): Appointment {
  return {
    id,
    startsAt,
    endsAt: startsAt,
    status,
    reason: null,
    note: null,
    source: "staff",
    patientId: null,
    patientName: id,
    species: null,
    isLinked: false,
    customerId: null,
    customerName: "—",
    customerPhone: null,
    staffId: null,
    staffName: "Unassigned",
    typeId: null,
    typeName: "Appointment",
    colour: "",
    arrivedAt: null,
    behaviouralAlert: null,
  }
}

// 10:00 in Vancouver on 18 Dec 2026 (UTC-8).
const NOW = new Date("2026-12-18T18:00:00Z")

describe("arrivingNext", () => {
  it("lists today's booked appointments in time order", () => {
    const list = [
      appt("c", "2026-12-18T22:00:00Z"),
      appt("a", "2026-12-18T17:30:00Z"),
      appt("b", "2026-12-18T19:00:00Z"),
    ]
    expect(arrivingNext(list, NOW, 5, TZ).map((a) => a.id)).toEqual(["a", "b", "c"])
  })

  it("leaves out anyone already here, still a request, or not booked for today", () => {
    const list = [
      appt("here", "2026-12-18T18:30:00Z", "arrived"),
      appt("seen", "2026-12-18T18:30:00Z", "in_progress"),
      appt("asked", "2026-12-18T18:30:00Z", "requested"),
      appt("yesterday", "2026-12-17T18:30:00Z"),
      appt("tomorrow", "2026-12-19T18:30:00Z"),
      appt("next", "2026-12-18T18:30:00Z"),
    ]
    expect(arrivingNext(list, NOW, 5, TZ).map((a) => a.id)).toEqual(["next"])
  })

  it("stops at the number asked for", () => {
    const list = Array.from({ length: 8 }, (_, i) => appt(`a${i}`, `2026-12-18T2${i % 4}:0${i}:00Z`))
    expect(arrivingNext(list, NOW, 5, TZ)).toHaveLength(5)
  })

  it("uses the practice's day, not UTC's", () => {
    // 01:00 UTC on the 19th is 17:00 on the 18th in Vancouver.
    expect(arrivingNext([appt("evening", "2026-12-19T01:00:00Z")], NOW, 5, TZ).map((a) => a.id)).toEqual(["evening"])
  })
})

describe("badgeCount", () => {
  it("shows a positive whole number", () => {
    expect(badgeCount(3)).toBe(3)
  })

  it("shows nothing rather than 0, NaN or a count that never loaded", () => {
    expect(badgeCount(0)).toBeUndefined()
    expect(badgeCount(Number.NaN)).toBeUndefined()
    expect(badgeCount(null)).toBeUndefined()
    expect(badgeCount(undefined)).toBeUndefined()
    expect(badgeCount(-2)).toBeUndefined()
  })
})
