"use client"

import { Check, ChevronDown, PawPrint } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { PetAvatar } from "@/components/screens/home/pet-avatar"
import type { Pet } from "@/lib/data"

interface PetContextSwitcherProps {
  pets: Pet[]
  selectedPetId: string | null
  onSelect: (petId: string | null) => void
}

/**
 * Picks which pet's chart is injected as context.
 *
 * Renders nothing when the owner has one pet or none — with a single pet the
 * answer is already about them, and a picker with one option is noise.
 */
export function PetContextSwitcher({ pets, selectedPetId, onSelect }: PetContextSwitcherProps) {
  if (pets.length < 2) return null

  const selected = pets.find((p) => p.id === selectedPetId) ?? null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex min-h-11 items-center gap-2 rounded-full px-3 text-body font-semibold text-foreground transition-colors hover:bg-muted">
        {selected ? <PetAvatar pet={selected} size={26} /> : <PawPrint className="h-4 w-4" />}
        <span className="max-w-[9rem] truncate">{selected ? `About ${selected.name}` : "General question"}</span>
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="center" className="w-56">
        {pets.map((pet) => {
          return (
            <DropdownMenuItem key={pet.id} onSelect={() => onSelect(pet.id)} className="gap-2">
              <PetAvatar pet={pet} size={24} />
              <span className="flex-1 truncate">{pet.name}</span>
              {pet.id === selectedPetId && <Check className="h-4 w-4 text-foreground" />}
            </DropdownMenuItem>
          )
        })}
        <DropdownMenuItem onSelect={() => onSelect(null)} className="gap-2">
          <PawPrint className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1">General question</span>
          {selectedPetId === null && <Check className="h-4 w-4 text-foreground" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
