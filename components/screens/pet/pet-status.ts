import type { PetStatus } from "@/lib/data"

/**
 * The badge colour for where a pet is. One table, read by Home's pet rail and
 * the pet's own page: "At Vet" was blue on one and amber on the other.
 */
export const PET_STATUS_TONE: Record<PetStatus, "success" | "idle" | "info" | "brand"> = {
  home: "success",
  away: "idle",
  "at-vet": "info",
  vacation: "brand",
}
