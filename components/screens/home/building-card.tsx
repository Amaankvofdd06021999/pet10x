"use client"

import { Building2, ChevronRight, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MissingInfoCard } from "@/components/screens/home/missing-info-card"
import { CaseCard } from "@/components/screens/home/case-card"
import type { useMyBuildingLink } from "@/lib/data"
import type { useMyCases } from "@/lib/data/live"

/**
 * Everything about the building, as one card on Home.
 *
 * It was three cards in a row — what is missing, the building row, and the
 * all-clear — each with its own border, reading as three separate alerts. Now
 * they are rows of one card, in that order, and the card is absent when none
 * of them has anything to say.
 */
export function BuildingCard({
  className = "",
  link,
  calm,
  cases,
  pet,
  onNavigate,
}: {
  className?: string
  link: ReturnType<typeof useMyBuildingLink>["data"]
  /** Home is in its quiet first-run state; a linked owner's building row then stays out of the way. */
  calm: boolean
  cases: ReturnType<typeof useMyCases>
  /** The pet the pending row suggests adding vaccines for. */
  pet?: { id: string; name: string }
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}) {
  const linked = link?.status === "approved"
  const pending = link?.status === "pending"

  return (
    <section className={`divide-y divide-border overflow-hidden rounded-lg border border-border bg-card empty:hidden ${className}`}>
      <MissingInfoCard onNavigate={onNavigate} />

      {/* Pending used to be a dead end: no word on how long, nothing to do
          meanwhile. It now says both, and the "meanwhile" is a button. */}
      {pending && (
        <div className="flex w-full items-start gap-3 p-4">
          <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-foreground" />
          <div className="min-w-0">
            <h3 className="text-body font-semibold text-foreground">Membership pending</h3>
            <p className="text-meta text-muted-foreground">{`${link.buildingName} will review your request`}</p>
            <p className="mt-1 text-meta text-muted-foreground">
              {pet
                ? `Usually approved within 2 days. Meanwhile, add ${pet.name}'s vaccines so approval is quick.`
                : "Usually approved within 2 days."}
            </p>
            {pet && (
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => onNavigate?.("pet-detail", pet.id, undefined, "vaccinations")}
              >
                Add vaccines
              </Button>
            )}
          </div>
        </div>
      )}

      {!pending && (!linked || !calm) && (
        <button
          onClick={() => onNavigate?.("link-building")}
          className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted"
        >
          <Building2 className="h-5 w-5 flex-shrink-0 text-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body font-semibold text-foreground">
              {linked ? link?.buildingName : "Link your building"}
            </span>
            <span className="block truncate text-meta text-muted-foreground">
              {linked ? `Linked${link?.unit ? ` · Unit ${link.unit}` : ""}` : "Access pet-friendly amenities & rules"}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
        </button>
      )}

      <CaseCard show="clear" cases={cases} link={link} onNavigate={onNavigate} />
    </section>
  )
}
