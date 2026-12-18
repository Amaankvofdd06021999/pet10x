"use client"

import { Gavel, ChevronRight, ShieldCheck } from "lucide-react"
import type { useMyCases } from "@/lib/data/live"
import type { useMyBuildingLink } from "@/lib/data"
import { isTerminal, STAGE_LABEL } from "@/lib/data/violations"

/**
 * The resident's bylaw standing, on their own front page.
 *
 * A warning or a fine is the most consequential thing a building sends a
 * resident, and it used to live two taps deep behind Profile. It is now always
 * present for anyone with an approved building link — INCLUDING when there is
 * nothing wrong, because "you have no violations" is itself the answer someone
 * opens this looking for, and a card that only appears when you are in trouble
 * cannot be checked.
 *
 * It is absent only for a resident with no approved link, who cannot have a
 * case at all.
 */
export function CaseCard({
  show,
  cases: { data: cases, isLoading },
  link,
  onNavigate,
}: {
  /** An open case is asked for at the top of Home, the all-clear further down
   *  beside the building, so Home mounts this twice over one read. */
  show: "open" | "clear"
  cases: ReturnType<typeof useMyCases>
  link: ReturnType<typeof useMyBuildingLink>["data"]
  onNavigate?: (screen: string, id?: string) => void
}) {
  if (link?.status !== "approved") return null

  if (isLoading) {
    if (show === "open") return null
    return <div className="h-[76px] animate-pulse rounded-lg bg-secondary" aria-hidden="true" />
  }

  const live = cases.filter((c) => !isTerminal(c.stage))
  const closed = cases.length - live.length

  /* ------------------------------ all clear ------------------------------ */
  if (live.length === 0) {
    if (show === "open") return null
    return (
      <button
        type="button"
        onClick={() => onNavigate?.("my-cases")}
        className="flex w-full items-center gap-3 rounded-lg card-interactive p-4 text-left"
      >
        <ShieldCheck className="h-5 w-5 flex-shrink-0 text-foreground" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold text-foreground">No bylaw violations</span>
          <span className="mt-0.5 block text-meta text-muted-foreground">
            {closed > 0
              ? `Nothing open with ${link.buildingName}. ${closed} closed ${closed === 1 ? "case" : "cases"} on file.`
              : `Nothing open with ${link.buildingName}.`}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    )
  }

  /* ------------------------- something to address ------------------------ */
  if (show === "clear") return null
  const owed = live.reduce(
    (sum, c) =>
      sum +
      c.fines
        .filter((f) => f.status === "issued" || f.status === "partially_paid" || f.status === "disputed")
        .reduce((s, f) => s + f.amountCents, 0),
    0,
  )
  // An appeal is open while a dispute on the case has no outcome yet — the same
  // predicate dispute_violation refuses a second filing on.
  const appealed = live.filter((c) => c.disputes.some((d) => !d.outcome)).length
  const headline = live[0]

  return (
    <button
      type="button"
      onClick={() => onNavigate?.("my-cases", live.length === 1 ? headline.id : undefined)}
      className="mb-6 flex w-full items-start gap-3 rounded-lg card-interactive p-4 text-left"
    >
      <Gavel className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-foreground">
          {live.length === 1
            ? `A bylaw case about ${headline.petName ?? "your pet"}`
            : `${live.length} open bylaw cases`}
        </span>
        <span className="mt-0.5 block text-meta text-muted-foreground">
          {live.length === 1
            ? `${headline.type} · ${STAGE_LABEL[headline.stage]}`
            : "Your building has open cases involving your unit."}
          {owed > 0 && (
            <>
              {" · "}
              <span className="font-semibold text-foreground">
                {new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(owed / 100)} owed
              </span>
            </>
          )}
        </span>
        <span className="mt-2 block text-meta font-semibold text-foreground underline underline-offset-4">
          {appealed > 0 ? "Your appeal is with the managers" : "Read it, and appeal if you disagree"}
        </span>
      </span>
      <ChevronRight className="mt-1 h-5 w-5 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  )
}
