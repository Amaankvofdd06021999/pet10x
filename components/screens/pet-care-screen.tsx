"use client"

import { Button } from "@/components/ui/button"
import { useEffect, useRef } from "react"
import { usePets, useSelectedPet } from "@/lib/data"
import { PetChips } from "@/components/screens/home/pet-chips"
import { CareTracker } from "@/components/screens/care/care-tracker"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { Plus, PawPrint } from "lucide-react"

interface PetCareScreenProps {
  onBack: () => void
  onNavigate?: (screen: string) => void
  /** Tab to open on, when arriving from a Today's Care tile, or
      `ROUTINE_VIEW` to open on the Routine. */
  initialKind?: string
  /** Pet to open on, when arriving from a schedule row that named one. */
  initialPetId?: string
}

/**
 * The standalone Trackers screen: a pet switcher above the shared tracker.
 *
 * The tracker itself lives in `CareTracker` so the pet's own detail screen can
 * show the same logs and targets without a second implementation — care is a
 * property of the animal, and the two views must never disagree about it.
 */
export function PetCareScreen({ onBack, onNavigate, initialKind, initialPetId }: PetCareScreenProps) {
  const { data: pets, isLoading: petsLoading } = usePets()
  /* The SAME remembered selection Home's goal tiles read. Held locally, this
     screen would open on whichever pet happens to be first, however carefully
     you picked Lola on Home —
     two surfaces answering one question two ways. */
  const { pet, select } = useSelectedPet()

  /* Applied exactly once, guarded by a ref.
   *
   * Without the guard this would re-assert the incoming pet on every render,
   * so tapping a chip would snap straight back to whichever pet the schedule
   * row named and the picker would be dead on this screen. Same once-only
   * shape as the assistant's default-pet effect. */
  const seeded = useRef(false)
  useEffect(() => {
    if (seeded.current || !initialPetId) return
    seeded.current = true
    select(initialPetId)
  }, [initialPetId, select])

  if (!petsLoading && pets.length === 0) {
    return (
      <ScreenShell onBack={onBack}>
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <PawPrint className="mb-3 h-8 w-8 text-foreground" />
          <h2 className="text-title font-semibold text-foreground">No pets yet</h2>
          <p className="mt-1.5 max-w-xs text-body text-muted-foreground">
            Add a pet to start tracking food, medicine and treats — every entry is saved to your account.
          </p>
          <Button onClick={() => onNavigate?.("add-pet")} className="mt-5">
            <Plus className="h-5 w-5" /> Add a pet
          </Button>
        </div>
      </ScreenShell>
    )
  }

  return (
    /* "Care" is the area's one name; "Trackers" was a fourth word for it. */
    <ScreenShell onBack={onBack} title="Care">
      <main className="ios-scroll flex-1 px-4 pb-24 pt-1">
        {/* The chips this screen used to keep its own copy of. One component,
            so Home and Trackers cannot drift about what a pet chip is or which
            one is selected. It returns null below two pets on its own. */}
        <PetChips className="mb-2" pets={pets} selectedId={pet?.id} onSelect={select} />

        {/* Remounted per pet: the tracker holds per-pet state (selected kind,
            unit, draft amounts) that must not survive a switch. */}
        {pet && <CareTracker key={pet.id} pet={pet} initialKind={initialKind} />}
      </main>
    </ScreenShell>
  )
}

function ScreenShell({ children, onBack, title }: { children: React.ReactNode; onBack: () => void; title?: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar title={title ?? ""} leftAction={<NavBackButton onClick={onBack} />} />
      {children}
    </div>
  )
}
