import { beforeEach, describe, expect, it, vi } from "vitest"

const rpc = vi.fn()
let client: { rpc: typeof rpc } | null = { rpc }
vi.mock("@/lib/supabase/client", () => ({ getSupabaseBrowserClient: () => client }))

import {
  fetchEmergencyDirectory,
  likelyHomeCount,
  orderFloorsForResponders,
  type EmergencyFloor,
  type EmergencyPet,
} from "./emergency"

const good = {
  valid: true,
  expires_at: "2026-10-15T00:00:00Z",
  building: { name: "Maple Court", address: null },
  totals: { total: 1, dogs: 1, cats: 0, other: 0 },
  floors: [],
}

describe("fetchEmergencyDirectory", () => {
  beforeEach(() => {
    rpc.mockReset()
    client = { rpc }
  })

  it("maps the server's valid:false to denied — a bad token, whatever the reason", async () => {
    rpc.mockResolvedValue({ data: { valid: false }, error: null })
    expect(await fetchEmergencyDirectory("t")).toEqual({ kind: "denied" })
  })

  it("maps a valid answer to the directory", async () => {
    rpc.mockResolvedValue({ data: good, error: null })
    const res = await fetchEmergencyDirectory("t")
    expect(res).toEqual({
      kind: "valid",
      data: { valid: true, expiresAt: good.expires_at, building: good.building, totals: good.totals, floors: [] },
    })
  })

  it("reads an RPC error as network, never denied: the link may be fine", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "boom" } })
    expect(await fetchEmergencyDirectory("t")).toEqual({ kind: "network" })
  })

  it("reads a thrown call as network", async () => {
    rpc.mockRejectedValue(new Error("Failed to fetch"))
    expect(await fetchEmergencyDirectory("t")).toEqual({ kind: "network" })
  })

  it("reads an empty answer as network", async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    expect(await fetchEmergencyDirectory("t")).toEqual({ kind: "network" })
  })

  it("reads valid:true missing the fields it renders as network, not a broken page", async () => {
    rpc.mockResolvedValue({ data: { valid: true }, error: null })
    expect(await fetchEmergencyDirectory("t")).toEqual({ kind: "network" })
  })

  it("reads no client as network", async () => {
    client = null
    expect(await fetchEmergencyDirectory("t")).toEqual({ kind: "network" })
  })
})

function pet(name: string, status = "home", notes: string | null = null): EmergencyPet {
  return { name, species: "dog", present: status === "home", status, notes, emergency: null }
}

function floor(n: number, pets: EmergencyPet[]): EmergencyFloor {
  return { floor: n, units: [{ unit: `${n}01`, pets }] }
}

describe("orderFloorsForResponders", () => {
  it("puts floors with a caution pet first, then the rest from the top down", () => {
    const floors = [
      floor(1, [pet("A")]),
      floor(2, [pet("B", "home", "Bites when startled")]),
      floor(10, [pet("C")]),
      floor(3, [pet("D")]),
      floor(5, [pet("E", "home", "Reactive to strangers")]),
    ]
    expect(orderFloorsForResponders(floors).map((f) => f.floor)).toEqual([5, 2, 10, 3, 1])
  })

  it("leaves the floors it was given untouched", () => {
    const floors = [floor(1, [pet("A")]), floor(2, [pet("B")])]
    orderFloorsForResponders(floors)
    expect(floors.map((f) => f.floor)).toEqual([1, 2])
  })

  it("handles no floors", () => {
    expect(orderFloorsForResponders([])).toEqual([])
  })
})

describe("likelyHomeCount", () => {
  it("counts only pets whose own status says they are home", () => {
    const pets = [pet("A"), pet("B", "away"), pet("C", "at_vet"), pet("D", "vacation"), pet("E")]
    expect(likelyHomeCount(pets)).toBe(2)
  })

  it("does not count a status it does not recognise", () => {
    expect(likelyHomeCount([pet("A", "unknown")])).toBe(0)
  })

  it("is zero with no pets", () => {
    expect(likelyHomeCount([])).toBe(0)
  })
})
