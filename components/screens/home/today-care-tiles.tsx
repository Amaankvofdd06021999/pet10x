"use client"

import { Check, Croissant, Footprints, Pill } from "lucide-react"
import { usePetCareToday, type CareEntry, type CareEntryKind, type CareTarget, type Species } from "@/lib/data"
import { careKindsFor, unitById } from "@/lib/data/care-catalog"
import { goalProgress } from "@/lib/care-progress"

/**
 * The three-up care strip from the design reference.
 *
 * Now reports PROGRESS AGAINST THE TARGET where one is set — "1 / 2 bowls"
 * rather than "Done". "Done" after a single meal was actively misleading for
 * a dog on two: the strip said the day was handled when half of it was.
 * Without a target it falls back to whether anything was logged, which is the
 * most that can honestly be said.
 *
 * The activity tile follows the species: a cat has playtime, not walks.
 */

const ACTIVITY_BY_SPECIES: Partial<Record<Species, CareEntryKind>> = {
  dog: "walk",
  cat: "play",
  bird: "play",
  small_mammal: "play",
  other: "play",
}

function startOfToday(): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/* A tile renders what it is handed. The read is made once, by TodayCareTiles:
   each tile used to fetch its own entries AND every target for the pet, so the
   strip cost six requests and read the same targets three times. */
function CareTile({
  species,
  kind,
  label,
  icon: Icon,
  entries,
  allTargets,
  onOpen,
}: {
  species?: Species
  kind: CareEntryKind
  label: string
  icon: typeof Croissant
  entries: CareEntry[]
  allTargets: CareTarget[]
  onOpen?: (kind: CareEntryKind) => void
}) {
  const today = entries.filter((e) => new Date(e.loggedAt).getTime() >= startOfToday())

  // Only daily goals. A weekly outing goal says nothing about whether today
  // is complete, and folding it in would make the tile wrong every other day.
  const daily = allTargets.filter((t) => t.kind === kind && t.isActive && t.period === "day")
  /* The same calculation the tracker shows per goal, added up — so the tile
     and the tracker cannot disagree about how far along the day is. */
  const progress = goalProgress(
    today.map((e) => ({ type: e.kind, label: e.label ?? "", amount: e.amount ?? 0 })),
    daily.map((t) => ({ type: t.kind, name: t.label, target: t.targetAmount ?? 0 })),
  )
  const goal = progress.reduce((sum, g) => sum + g.target, 0)
  const hasTarget = daily.length > 0 && goal > 0
  const loggedTotal = hasTarget
    ? progress.reduce((sum, g) => sum + g.done, 0)
    : today.reduce((sum, e) => sum + (e.amount ?? 0), 0)

  const met = hasTarget ? loggedTotal >= goal : today.length > 0
  const unit = hasTarget ? unitById(species, kind, daily[0].unit ?? null).label : ""

  const detail = hasTarget
    ? `${+loggedTotal.toFixed(2)} / ${goal}${unit ? ` ${unit}` : ""}`
    : today.length > 1
      ? `${today.length} logged`
      : today.length === 1
        ? "Done"
        : "Not yet"

  return (
    <button
      onClick={() => onOpen?.(kind)}
      aria-label={
        hasTarget
          ? `${label} — ${detail}, daily goal ${met ? "met" : "not met"}. Open care.`
          : `${label} — ${met ? "logged today" : "not logged today"}. Open care.`
      }
      className="flex min-w-0 flex-col items-center gap-0.5 px-2 py-3.5 transition-colors hover:bg-muted"
    >
      <Icon className="mb-1 h-5 w-5 text-foreground" />
      <span className="text-meta font-semibold text-foreground">{label}</span>
      <span className="flex items-center gap-1 text-caption text-muted-foreground">
        {met && <Check className="h-3 w-3 text-success" strokeWidth={3} />}
        {detail}
      </span>
    </button>
  )
}

export function TodayCareTiles({
  petId,
  species,
  onOpen,
}: {
  petId?: string
  species?: Species
  onOpen?: (kind: CareEntryKind) => void
}) {
  // Only kinds this species actually has — a fish tile for Walk was the same
  // class of mistake as offering a goldfish owner a Walk tab.
  const available: string[] = careKindsFor(species).map((k) => k.kind)
  const activity = ACTIVITY_BY_SPECIES[species ?? "other"]

  // CareEntryKind is wider than the catalogue's CareKindId ("other" exists in
  // the enum but is never a tile); compare as strings rather than widen either.
  type Tile = { kind: CareEntryKind; label: string; icon: typeof Croissant }
  const tiles: Tile[] = (
    [
      { kind: "food", label: "Food", icon: Croissant },
      ...(activity && available.includes(activity)
        ? [{ kind: activity, label: activity === "walk" ? "Walk" : "Play", icon: Footprints } as Tile]
        : []),
      { kind: "medicine", label: "Meds", icon: Pill },
    ] as Tile[]
  ).filter((t) => available.includes(t.kind))

  /* One read for the strip: the targets, and the entries for these kinds. It
     re-reads itself when an entry for this pet is logged anywhere — ticking a
     schedule row above updates the tile without leaving Home. Called before
     the early return below so the hook order never changes. */
  const { entriesByKind, targets } = usePetCareToday(
    petId,
    tiles.map((t) => t.kind),
  )

  if (tiles.length === 0) return null

  return (
    <div className={`grid divide-x divide-border overflow-hidden rounded-lg border border-border bg-card ${tiles.length === 3 ? "grid-cols-3" : tiles.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
      {tiles.map((t) => (
        <CareTile
          key={t.kind}
          species={species}
          onOpen={onOpen}
          entries={entriesByKind[t.kind] ?? []}
          allTargets={targets}
          {...t}
        />
      ))}
    </div>
  )
}
