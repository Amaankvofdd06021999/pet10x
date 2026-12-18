import type { ClinicRole, BusinessTier } from "./context"

/**
 * Reading what someone typed into the emergency lookup.
 *
 * The emergency record is opened by Pet10x pet id (clinic_emergency_pull), so
 * the lookup's job is to get from what is in front of the desk to that id:
 * a microchip, the owner's phone or the pet's name, searched among the
 * practice's own patients linked to Pet10x. A pet id read from a tag still
 * works as it is. A desk code is recognised so the screen can say where it
 * goes: redeeming one shares the record with the owner's consent, which needs
 * no emergency access at all.
 */
export type LookupInput =
  | { kind: "empty" }
  | { kind: "pet-id"; petId: string }
  | { kind: "desk-code"; code: string }
  | { kind: "search"; term: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Six to eight letters and digits, with at least one of each (A7K2QM). A pet
// name has no digits; a chip or phone has no letters.
const DESK_CODE = /^(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6,8}$/

export function readLookupInput(raw: string): LookupInput {
  const value = raw.trim()
  if (UUID.test(value)) return { kind: "pet-id", petId: value.toLowerCase() }
  if (DESK_CODE.test(value.toUpperCase())) return { kind: "desk-code", code: value.toUpperCase() }
  if (value.length < 2) return { kind: "empty" }
  return { kind: "search", term: value }
}

/**
 * Who may open an emergency record, said to someone who cannot. Mirrors
 * capabilities().emergencyPull, which mirrors clinic_emergency_pull.
 */
export function emergencyAccessNote(role: ClinicRole | null, tier: BusinessTier | null): string | null {
  const clinical = role === "owner" || role === "veterinarian" || role === "nurse"
  if (clinical && tier === "verified") return null
  if (!clinical) {
    return "Only a veterinarian or nurse can open an emergency record. Ask one of them to look the animal up; you can still call the owner and mark arrivals."
  }
  return "Emergency records open once Pet10x has verified the practice. Request verification from the banner on Today."
}
