/**
 * The category chips under the Services search box.
 *
 * A business's `category` is free text from two writers — the signup form's
 * list ("Dog walking", "Veterinary") and the type registry's codes ("walking",
 * "veterinary") — so each chip names, positively, the words that put a
 * business in it. Tags are read too, for the "Other" businesses that describe
 * themselves there. An unknown chip matches nothing.
 */
export const SERVICE_CHIPS = [
  { id: "all", label: "All" },
  { id: "grooming", label: "Grooming" },
  { id: "walking", label: "Walking" },
  { id: "sitting", label: "Sitting" },
  { id: "training", label: "Training" },
  { id: "vets", label: "Vets" },
] as const

export type ServiceChip = (typeof SERVICE_CHIPS)[number]["id"]

const WORDS: Record<Exclude<ServiceChip, "all">, RegExp> = {
  grooming: /\b(groom\w*|spa|salon)\b/i,
  walking: /\b(walk\w*)\b/i,
  sitting: /\b(sitt\w*|sitter|boarding|daycare|day care)\b/i,
  training: /\b(train\w*|behaviou?r\w*)\b/i,
  vets: /\b(vet|vets|veterinar\w*)\b/i,
}

export function matchesServiceChip(chip: string, business: { category: string; tags?: string[] }): boolean {
  if (chip === "all") return true
  if (!Object.hasOwn(WORDS, chip)) return false
  const re = WORDS[chip as keyof typeof WORDS]
  return [business.category, ...(business.tags ?? [])].some((text) => re.test(text ?? ""))
}
