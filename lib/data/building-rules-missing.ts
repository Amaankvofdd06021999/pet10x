import type { Gap } from "./completeness"
import type { Requirement } from "./building-rules"
import { requirementStatus } from "./building-rules-status"

/**
 * What the building rules screen leads with: for each of the viewer's pets,
 * how many of the building's checked requirements it does not meet yet, and
 * the first one to fix. Pure, so the order it promises is tested here rather
 * than worked out in the screen.
 *
 * `gaps` must be computed against the building on screen — the same caveat
 * `requirementStatus` carries.
 */

type PetRef = { id: string; name: string }

export type PetMissing<P extends PetRef = PetRef> = {
  pet: P
  count: number
  /** The first unmet requirement, in the order the screen lists them. */
  first: Gap
}

export function missingByPet<P extends PetRef>(requirements: Requirement[], pets: P[], gaps: Gap[]): PetMissing<P>[] {
  const out: PetMissing<P>[] = []
  for (const pet of pets) {
    const unmet: Gap[] = []
    for (const r of requirements) {
      const status = requirementStatus(r.key, pet.id, gaps)
      if (status.state === "unmet") unmet.push(status.gap)
    }
    if (unmet.length > 0) out.push({ pet, count: unmet.length, first: unmet[0] })
  }
  return out
}

/** Requirements some pet does not meet come first; each group keeps its order. */
export function unmetFirst(requirements: Requirement[], pets: PetRef[], gaps: Gap[]): Requirement[] {
  const isUnmet = (r: Requirement) => pets.some((p) => requirementStatus(r.key, p.id, gaps).state === "unmet")
  return [...requirements.filter(isUnmet), ...requirements.filter((r) => !isUnmet(r))]
}
