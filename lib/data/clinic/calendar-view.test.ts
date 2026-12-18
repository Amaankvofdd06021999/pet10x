import { describe, it, expect } from "vitest"
import { slotAt, clockLabel, sortByStart, nowLineIndex } from "./calendar-view"
import { zonedDateTime, zonedDayStart } from "./time"

// The grid runs 07:00 to 20:00 at 1.5 px a minute.
const START = 7 * 60
const END = 20 * 60
const PX = 1.5

describe("slotAt", () => {
  it("rounds a tap down to the quarter hour it falls in", () => {
    // 11:38 is 278 minutes after 07:00.
    expect(slotAt(278 * PX, PX, START, END)).toBe(11 * 60 + 30)
    expect(slotAt(270 * PX, PX, START, END)).toBe(11 * 60 + 30)
    expect(slotAt(269 * PX, PX, START, END)).toBe(11 * 60 + 15)
  })

  it("keeps a tap at the very top or bottom inside the day", () => {
    expect(slotAt(-5, PX, START, END)).toBe(START)
    expect(slotAt(0, PX, START, END)).toBe(START)
    // The last slot that still fits a quarter hour starts at 19:45.
    expect(slotAt((END - START) * PX, PX, START, END)).toBe(END - 15)
    expect(slotAt((END - START) * PX + 40, PX, START, END)).toBe(END - 15)
  })
})

describe("clockLabel", () => {
  it("writes minutes since midnight as a 24-hour time", () => {
    expect(clockLabel(7 * 60)).toBe("07:00")
    expect(clockLabel(11 * 60 + 30)).toBe("11:30")
    expect(clockLabel(19 * 60 + 45)).toBe("19:45")
  })
})

describe("sortByStart and nowLineIndex", () => {
  const appts = [
    { id: "c", startsAt: "2026-12-17T19:00:00.000Z" },
    { id: "a", startsAt: "2026-12-17T16:30:00.000Z" },
    { id: "b", startsAt: "2026-12-17T18:15:00.000Z" },
  ]

  it("orders the day by start time without changing the input", () => {
    expect(sortByStart(appts).map((a) => a.id)).toEqual(["a", "b", "c"])
    expect(appts.map((a) => a.id)).toEqual(["c", "a", "b"])
  })

  it("puts the Now line before the first visit that has not started", () => {
    const sorted = sortByStart(appts)
    expect(nowLineIndex(sorted, new Date("2026-12-17T18:42:00.000Z"))).toBe(2)
    expect(nowLineIndex(sorted, new Date("2026-12-17T08:00:00.000Z"))).toBe(0)
  })

  it("puts the Now line at the end once every visit has started", () => {
    expect(nowLineIndex(sortByStart(appts), new Date("2026-12-17T23:00:00.000Z"))).toBe(3)
  })

  it("keeps a visit starting this minute above the line", () => {
    expect(nowLineIndex(sortByStart(appts), new Date("2026-12-17T18:15:00.000Z"))).toBe(2)
  })
})

describe("zonedDateTime", () => {
  // Los Angeles, not Vancouver: British Columbia's move to permanent daylight
  // time means Vancouver's winter offset depends on the tz data installed.
  it("reads a wall-clock time in the practice's timezone, not the browser's", () => {
    expect(zonedDateTime("2026-12-17", "11:30", "America/Los_Angeles").toISOString()).toBe("2026-12-17T19:30:00.000Z")
    expect(zonedDateTime("2026-07-01", "09:00", "America/Los_Angeles").toISOString()).toBe("2026-07-01T16:00:00.000Z")
    expect(zonedDateTime("2026-12-17", "11:30", "Europe/London").toISOString()).toBe("2026-12-17T11:30:00.000Z")
  })

  it("is right after the clocks go forward that morning", () => {
    // Los Angeles springs forward at 02:00 on 8 March 2026.
    expect(zonedDateTime("2026-03-08", "10:30", "America/Los_Angeles").toISOString()).toBe("2026-03-08T17:30:00.000Z")
  })

  it("agrees with zonedDayStart at midnight", () => {
    expect(zonedDateTime("2026-12-17", "00:00", "America/Los_Angeles").getTime()).toBe(
      zonedDayStart("2026-12-17", "America/Los_Angeles").getTime(),
    )
  })
})
