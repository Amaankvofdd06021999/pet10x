"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { canOptimize } from "@/lib/image-src"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { undoable } from "@/components/undoable"
import type { DeferredActionHandle } from "@/lib/deferred-action"
import { MapPin, PawPrint } from "lucide-react"
import {
  setIncidentStatus,
  escalateIncident,
  isOpenIncident,
  INCIDENT_TYPE_LABEL,
  INCIDENT_STATUS_LABEL,
  type IncidentStatus,
  type ManagerIncident,
} from "@/lib/data/incidents"
import { incidentState } from "@/lib/data/status-map"
import { notifyManagerQueueChanged } from "@/lib/data/manager-queue-live"
import { WORK_STATE_VARIANT } from "@/lib/work-state"

/** A "lat, lng" pair anywhere in a location string (reporters may send raw GPS). */
const COORD_RE = /(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/

/** Google Maps deep link — a precise pin when we have coordinates, a search otherwise. */
export function mapUrl(location: string): string {
  const m = location.match(COORD_RE)
  const query = m ? `${m[1]},${m[2]}` : location
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

/** Show the human part; a trailing "(lat, lng)" is for the map link, not the eye. */
export function locationLabel(location: string): string {
  return location.replace(/\s*\(-?\d{1,3}\.\d+\s*,\s*-?\d{1,3}\.\d+\)\s*$/, "").trim() || location
}

/* ------------------------------------------------------------------ */
/* Incident triage — the manager's half of the reporting loop.         */
/* ------------------------------------------------------------------ */

/* The badge colour comes from the shared status map (`incidentState` in
 * lib/data/status-map.ts), the same one Violations and the dashboard use.
 *
 * That map is keyed on the ENUM, not on `string`. As `Record<string, string>`
 * a status added to `incident_status` compiled silently and rendered with no
 * badge class at all — the same shape that made the manager dashboard label
 * every violation "Investigation" for weeks. `IncidentStatus` is an alias of
 * `Database["public"]["Enums"]["incident_status"]`, so a seventh value is a
 * compile error there: migration -> regenerate `database.types.ts` -> the map
 * is missing a key. */

export function IncidentCard({
  incident,
  onChange,
  buildingName = null,
}: {
  incident: ManagerIncident
  onChange: () => void
  /**
   * The report's building, from `useBuildingScope().buildingName` — set only
   * where "Unit 402" alone is ambiguous (more than one building, or a failed
   * load). The parent decides; the card just says it.
   */
  buildingName?: string | null
}) {
  const [busy, setBusy] = useState(false)
  // A status shown ahead of the write while its Undo is up, and the status it
  // replaced. Once the list reloads with a different status the server has
  // caught up and the real one shows again; Undo or a refused write clear it.
  const [pending, setPending] = useState<{ next: IncidentStatus; from: IncidentStatus } | null>(null)
  // The Undo still running, so any other action writes it first rather than
  // being overwritten by it five seconds later.
  const inFlight = useRef<DeferredActionHandle | null>(null)
  const [confirming, setConfirming] = useState<"dismiss" | "escalate" | null>(null)
  const status = pending && pending.from === incident.status ? pending.next : incident.status
  const open = isOpenIncident(status)
  // A case needs a subject: a report with no pet picked cannot become one.
  const canEscalate = incident.petId !== null

  function changed() {
    onChange()
    notifyManagerQueueChanged()
  }

  /** Write any Acknowledge/Resolve still inside its Undo window, now. */
  async function settlePending() {
    const handle = inFlight.current
    inFlight.current = null
    await handle?.flush()
  }

  async function move(status: Parameters<typeof setIncidentStatus>[1], label: string) {
    setBusy(true)
    await settlePending()
    const { error } = await setIncidentStatus(incident.id, status)
    setBusy(false)
    if (error) return toast.error("Couldn't update", { description: error })
    toast.success(label)
    changed()
  }

  /* Acknowledge and Resolve: shown at once, written after the five-second
     Undo, and still written if the manager leaves the screen. */
  async function moveUndoable(next: "triaged" | "resolved", label: string) {
    await settlePending()
    const from = incident.status
    const handle = undoable(label, {
      hide: () => setPending({ next, from }),
      restore: () => setPending(null),
      commit: async () => {
        const res = await setIncidentStatus(incident.id, next)
        if (inFlight.current === handle) inFlight.current = null
        if (!res.error) changed()
        return res
      },
    })
    inFlight.current = handle
  }

  /** Dismiss and Escalate, once confirmed. A failure stays in the dialog. */
  async function confirm(): Promise<{ error: string | null }> {
    await settlePending()
    if (confirming === "dismiss") {
      const { error } = await setIncidentStatus(incident.id, "dismissed")
      if (error) return { error }
      toast.success("Dismissed")
      changed()
      return { error: null }
    }
    const { error } = await escalateIncident(incident.id)
    if (error) return { error }
    toast.success("Escalated to a violation", {
      description: "A violation was opened and linked to this report.",
    })
    changed()
    return { error: null }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Badge variant={WORK_STATE_VARIANT[incidentState(status)]}>{INCIDENT_STATUS_LABEL[status]}</Badge>
            {incident.isAnonymous && <span className="text-meta text-muted-foreground">Anonymous</span>}
          </div>
          <h3 className="mt-0.5 text-title text-foreground">{INCIDENT_TYPE_LABEL[incident.type]}</h3>
          {buildingName && <p className="text-meta text-muted-foreground">{buildingName}</p>}
          <p className="mt-1.5 text-body text-foreground">{incident.description}</p>

          {/* What the reporter photographed. Most reports carry nothing, so this
              renders only when there is something to show — an empty state here
              would be noise on the majority of cards. A report that *does* carry
              photos we couldn't sign says so instead of going quiet, because a
              silent strip and an empty one would otherwise read the same. */}
          {incident.evidenceCount > 0 && (
            <div className="mt-4">
              <p className="text-meta text-muted-foreground">
                {incident.evidenceUrls.length === 0
                  ? `${incident.evidenceCount} photo${incident.evidenceCount === 1 ? "" : "s"} attached — couldn't load ${incident.evidenceCount === 1 ? "it" : "them"} just now`
                  : `${incident.evidenceUrls.length} photo${incident.evidenceUrls.length === 1 ? "" : "s"} from the reporter`}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {incident.evidenceUrls.map((url, i) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open full size"
                    className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted"
                  >
                    <Image
                      src={url}
                      alt={`Evidence photo ${i + 1} of ${incident.evidenceUrls.length}`}
                      fill
                      sizes="80px"
                      className="object-cover"
                      // Private evidence: a resized copy would sit in the server's image
                      // cache after the signed link expires. Serve the original.
                      unoptimized
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Who was reported.
              The reporter picks the pet from photos and never sees a unit; the
              manager needs the unit and the owner, because acting on the report
              means knocking on a door. The identification is the reporter's
              guess, so it is labelled as one rather than stated as fact. */}
          {incident.petId && (
            <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
              <span className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-full bg-muted">
                {incident.petPhotoUrl ? (
                  <Image src={incident.petPhotoUrl} alt="" fill sizes="44px" className="object-cover" unoptimized={!canOptimize(incident.petPhotoUrl)} />
                ) : (
                  <span className="flex h-full w-full items-center justify-center">
                    <PawPrint className="h-5 w-5 text-muted-foreground" />
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-semibold text-foreground">
                  {incident.petName}
                  {incident.petBreed ? (
                    <span className="font-normal text-muted-foreground"> · {incident.petBreed}</span>
                  ) : null}
                </p>
                <p className="truncate text-meta text-muted-foreground">
                  {[incident.petUnit && `Unit ${incident.petUnit}`, incident.petOwnerName]
                    .filter(Boolean)
                    .join(" · ") || "Owner not on file"}
                </p>
              </div>
              <Badge variant="neutral" className="flex-shrink-0">
                Identified by reporter
              </Badge>
            </div>
          )}

          <p className="mt-3 text-meta text-muted-foreground">
            {incident.reference && <span className="font-mono">{incident.reference}</span>}
            {incident.location && (
              <>
                {" · "}
                <a
                  href={mapUrl(incident.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-foreground underline decoration-dotted underline-offset-2"
                  title="Open in Google Maps"
                >
                  <MapPin className="h-3 w-3" />
                  {locationLabel(incident.location)}
                </a>
              </>
            )}
            {incident.unitInvolved && <> &middot; Unit {incident.unitInvolved}</>}
            {!buildingName && incident.buildingName && <> &middot; {incident.buildingName}</>}
            {" · "}
            {new Date(incident.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-border pt-4">
          {/* Resolve last, on the right, as Approve is on every card. */}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="quiet" disabled={busy} onClick={() => setConfirming("dismiss")}>
              Dismiss
            </Button>
            {status === "submitted" && (
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => moveUndoable("triaged", "Acknowledged")}>
                Acknowledge
              </Button>
            )}
            {status !== "investigating" && (
              <Button
                size="sm"
                variant="secondary"
                loading={busy}
                onClick={() => move("investigating", "Marked as investigating")}
              >
                Investigate
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={busy || !canEscalate}
              aria-describedby={canEscalate ? undefined : `escalate-hint-${incident.id}`}
              onClick={() => setConfirming("escalate")}
            >
              Escalate to violation
            </Button>
            <Button size="sm" disabled={busy} onClick={() => moveUndoable("resolved", "Marked resolved")}>
              Resolve
            </Button>
          </div>
          {!canEscalate && (
            <p id={`escalate-hint-${incident.id}`} className="mt-2 text-meta text-muted-foreground">
              Identify the pet on this report before escalating it — a case needs a subject.
            </p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(next) => {
          if (!next) setConfirming(null)
        }}
        title={confirming === "escalate" ? "Escalate to a violation?" : "Dismiss this report?"}
        description={
          confirming === "escalate"
            ? `A violation is opened${incident.petName ? ` against ${incident.petName}` : ""} and linked to this report. The report leaves the open list.`
            : "It leaves the open list as dismissed. The reporter's words stay on the record."
        }
        confirmLabel={confirming === "escalate" ? "Escalate" : "Dismiss"}
        tone={confirming === "dismiss" ? "danger" : "default"}
        onConfirm={confirm}
      />
    </div>
  )
}
