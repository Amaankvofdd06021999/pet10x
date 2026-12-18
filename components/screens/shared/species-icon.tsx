import { Bird, Cat, Dog, PawPrint } from "lucide-react"

/** The animal's kind as a line icon, in the same weight as the rest of the app. */
export function SpeciesIcon({ species }: { species: string | null }) {
  const Icon = species === "cat" ? Cat : species === "bird" ? Bird : species === "dog" ? Dog : PawPrint
  return <Icon className="size-5 flex-shrink-0 text-foreground" aria-hidden="true" />
}
