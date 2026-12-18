"use client"

import { Building2, ChevronRight, Landmark } from "lucide-react"

/**
 * Who is this report for?
 *
 * The two destinations are genuinely different systems with different powers,
 * and picking the wrong one means nothing happens. A strata can fine a
 * resident over barking; it cannot do anything about a stray that bit someone
 * in the park. A city can seize a dangerous animal; it will not act on a
 * neighbour's litter tray. Saying which is which up front is the whole job of
 * this screen.
 */
export function ReportChooser({
  onBuilding,
  onMunicipal,
  buildingName,
  needsLink = false,
}: {
  onBuilding: () => void
  onMunicipal: () => void
  /** Present when the reporter is a linked resident — they skip the code step. */
  buildingName?: string | null
  /**
   * A signed-in resident with no building yet. The building card then says so
   * and leads to linking, instead of a dead end.
   */
  needsLink?: boolean
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-8 pt-2">
      <h2 className="text-display text-foreground">Report an incident</h2>
      {/* Danger first: someone in an emergency should not have to read two cards to find 911. */}
      <p className="mt-2 rounded-lg border border-border bg-card p-4 text-meta text-foreground">
        If an animal or a person is in immediate danger, call <span className="font-semibold">911</span>.
        Pet10x is not an emergency service.
      </p>
      <p className="mt-4 text-body text-muted-foreground">
        Two places can act, and they can act on different things. Pick whichever fits.
      </p>

      <div className="mt-7 flex flex-col gap-3">
        <button
          onClick={onBuilding}
          className="flex items-start gap-4 rounded-lg card-interactive p-5 text-left transition-colors active:bg-muted"
        >
          <Building2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-semibold text-foreground">
              {buildingName ? `My building — ${buildingName}` : needsLink ? "Link your building first" : "A building manager"}
            </span>
            <span className="mt-1 block text-meta text-muted-foreground">
              Noise, waste, off-leash in common areas, damage, an unregistered pet. Goes to the strata, who
              can warn or fine.
            </span>
            <span className="mt-2 block text-meta text-muted-foreground">
              {buildingName
                ? "You're already linked — no code needed."
                : needsLink
                  ? "Join your building with its code, then report from here."
                  : "You'll need the building code."}
            </span>
          </span>
          <ChevronRight className="mt-0.5 h-5 w-5 flex-shrink-0 text-muted-foreground" />
        </button>

        <button
          onClick={onMunicipal}
          className="flex items-start gap-4 rounded-lg card-interactive p-5 text-left transition-colors active:bg-muted"
        >
          <Landmark className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-semibold text-foreground">Local municipality</span>
            <span className="mt-1 block text-meta text-muted-foreground">
              An animal attacked a pet or a person, is behaving dangerously, or is running loose — anywhere,
              not just in a building.
            </span>
            <span className="mt-2 block text-meta text-muted-foreground">
              You&apos;ll need a postal code or your location.
            </span>
          </span>
          <ChevronRight className="mt-0.5 h-5 w-5 flex-shrink-0 text-muted-foreground" />
        </button>
      </div>
    </div>
  )
}
