/**
 * The resident link behind a pet, so "Request info" can be offered on a pet's
 * row (a registration, a compliance row) and not only on a resident's.
 *
 * `/api/manager/request-info` is keyed on `resident_links.id`. A pet row knows
 * its owner and its building; the owner's link in THAT building is the one to
 * chase. A link in another building is a different relationship with a
 * different manager, so it never stands in.
 */
export function linkForPet<L extends { profileId: string; buildingId: string | null }>(
  petId: string,
  pets: { id: string; ownerId: string; buildingId: string | null }[],
  links: L[],
): L | null {
  const pet = pets.find((p) => p.id === petId)
  if (!pet || !pet.buildingId) return null
  return links.find((l) => l.profileId === pet.ownerId && l.buildingId === pet.buildingId) ?? null
}
