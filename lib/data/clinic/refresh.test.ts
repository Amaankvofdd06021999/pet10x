import { describe, it, expect } from "vitest"
import { refreshEvery, nextRefreshDelay, updatedAgoLabel, MIN_REFRESH_MS } from "./refresh"

describe("refreshEvery", () => {
  it("never refreshes more often than every 20 seconds", () => {
    expect(MIN_REFRESH_MS).toBe(20_000)
    expect(refreshEvery(5_000)).toBe(20_000)
    expect(refreshEvery(30_000)).toBe(30_000)
  })

  it("is off when no interval is asked for", () => {
    expect(refreshEvery(undefined)).toBeNull()
    expect(refreshEvery(0)).toBeNull()
    expect(refreshEvery(Number.NaN)).toBeNull()
  })
})

describe("nextRefreshDelay", () => {
  it("waits out what is left of the interval since the last load", () => {
    expect(nextRefreshDelay(1_000, 6_000, 20_000)).toBe(15_000)
  })

  it("is due at once when the screen comes back after longer than the interval", () => {
    expect(nextRefreshDelay(0, 90_000, 20_000)).toBe(0)
  })

  it("is due at once when nothing has loaded yet", () => {
    expect(nextRefreshDelay(null, 5_000, 20_000)).toBe(0)
  })
})

describe("updatedAgoLabel", () => {
  it("says just now for the first few seconds", () => {
    expect(updatedAgoLabel(10_000, 12_000)).toBe("Updated just now")
  })

  it("counts seconds, then minutes", () => {
    expect(updatedAgoLabel(0, 10_000)).toBe("Updated 10s ago")
    expect(updatedAgoLabel(0, 59_000)).toBe("Updated 59s ago")
    expect(updatedAgoLabel(0, 60_000)).toBe("Updated 1 min ago")
    expect(updatedAgoLabel(0, 5 * 60_000 + 20_000)).toBe("Updated 5 min ago")
  })

  it("says nothing until the first load", () => {
    expect(updatedAgoLabel(null, 10_000)).toBe("")
  })
})
