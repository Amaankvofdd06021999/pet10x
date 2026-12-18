/**
 * The starter questions under Ask's empty state.
 *
 * They used to be four fixed, generic questions. With a pet chosen they now
 * come from that pet's own records — a rabies shot coming due, its food, its
 * age — so the first tap already asks something worth asking. With no pet
 * (a general question) the four originals stay.
 *
 * Pure, so vitest can reach every line; the screen only passes the pet in.
 */
import { calendarDaysBetween, daysUntil, localDayKey, todayKey } from "./dates"
import { canonicalVaccineKey } from "./data/vaccines"

export const DEFAULT_STARTERS = [
  "What should I watch for as my pet gets older?",
  "Is this food a good choice for my pet?",
  "How often should my pet see a vet?",
  "What are early signs of dental disease?",
]

export const MAX_STARTERS = 4

/** How far ahead a rabies shot coming due is worth a question. */
const RABIES_WINDOW_DAYS = 60

export type StarterPet = {
  name: string
  species: string
  dob?: string | null
  vaccinations?: { name: string; expiresOn: string | null }[]
}

const SPECIES_WORD: Record<string, string> = {
  dog: "dog",
  cat: "cat",
  bird: "bird",
  small_mammal: "small pet",
  fish: "fish",
  reptile: "reptile",
}

/** Dogs and most others count as senior from seven; cats from ten. */
function seniorFrom(species: string): number {
  return species === "cat" ? 10 : 7
}

function ageInYears(dob: string | null | undefined, now: Date): number | null {
  if (!dob) return null
  const born = localDayKey(dob)
  if (born === "") return null
  const days = calendarDaysBetween(born, todayKey(now))
  if (days === null || days < 0) return null
  return days / 365.25
}

function rabiesQuestion(pet: StarterPet, now: Date): string | null {
  const dueIn = (pet.vaccinations ?? [])
    .filter((v) => canonicalVaccineKey(v.name) === "rabies")
    .map((v) => daysUntil(v.expiresOn, now))
    .filter((d): d is number => d !== null)
  if (dueIn.length === 0) return null
  // The latest shot is the one that counts.
  const days = Math.max(...dueIn)
  if (days > RABIES_WINDOW_DAYS) return null
  if (days < 0) return `${pet.name}'s rabies shot is overdue: what should I do?`
  if (days === 0) return `${pet.name}'s rabies is due today: what should I know?`
  const when =
    days < 14 ? `${days} day${days === 1 ? "" : "s"}` : `${Math.round(days / 7)} weeks`
  return `${pet.name}'s rabies is due in ${when}: what should I know?`
}

function ageQuestion(pet: StarterPet, now: Date): string | null {
  const age = ageInYears(pet.dob, now)
  if (age === null) return null
  if (age < 1) return `What does ${pet.name} need in the first year?`
  if (age >= seniorFrom(pet.species)) return `What should I watch for as ${pet.name} gets older?`
  return `How often should ${pet.name} see a vet?`
}

export function askStarters(pet: StarterPet | null, now: Date = new Date()): string[] {
  if (!pet || !pet.name.trim()) return DEFAULT_STARTERS

  const kind = SPECIES_WORD[pet.species]
  const out: string[] = []
  const add = (q: string | null) => {
    if (q && !out.includes(q) && out.length < MAX_STARTERS) out.push(q)
  }

  add(rabiesQuestion(pet, now))
  add(kind ? `Is ${pet.name}'s food a good choice for a ${kind}?` : `Is ${pet.name}'s food a good choice?`)
  add(ageQuestion(pet, now))
  // Topped up with the general ones, said about this pet.
  add("What are early signs of dental disease?")
  add(`How often should ${pet.name} see a vet?`)
  add(`What should I watch for as ${pet.name} gets older?`)
  return out
}
