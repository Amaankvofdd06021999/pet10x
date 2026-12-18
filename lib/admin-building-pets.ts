"use client"

import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { dbErrorMessage } from "@/lib/data/db-error"
import type { PetComplianceInput } from "@/lib/data/portfolio"

/**
 * One building's pets, in the shape the bylaw impact preview reads — the same
 * columns `useComplianceInputs` asks for, scoped to one building so the admin's
 * "Save rules" preview doesn't load every pet on the platform. A read only:
 * `pets_select` and the child tables' policies admit an admin.
 */
export async function fetchBuildingComplianceInputs(
  buildingId: string,
): Promise<{ data: PetComplianceInput[] | null; error: string | null }> {
  const supabase = getSupabaseBrowserClient()
  if (!supabase) return { data: null, error: "Supabase is not configured." }
  const { data: rows, error } = await supabase
    .from("pets")
    .select("id, building_id, owner_id, name, neutered, pet_vaccinations ( name, status ), pet_documents ( kind ), pet_emergency_contacts ( id )")
    .eq("building_id", buildingId)
    .is("deleted_at", null)
  if (error) return { data: null, error: dbErrorMessage(error, "Couldn't load this building's pets. Try again.") }
  return {
    data: (rows ?? []).map((r) => ({
      petId: r.id,
      buildingId: r.building_id,
      ownerId: r.owner_id ?? null,
      name: r.name,
      neutered: r.neutered,
      vax: (r.pet_vaccinations as { name: string; status: string }[] | null) ?? [],
      docs: (r.pet_documents as { kind: string }[] | null) ?? [],
      hasEmergencyContact: ((r.pet_emergency_contacts as { id: string }[] | null) ?? []).length > 0,
    })),
    error: null,
  }
}
