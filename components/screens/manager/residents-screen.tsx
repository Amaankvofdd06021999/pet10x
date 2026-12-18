"use client"

import { useState } from "react"
import { IOSNavBar } from "@/components/ios-nav-bar"
import {
  useBuildingResidents,
  useBuildingPets,
  computeComplianceGaps,
  approveResidentLink,
  denyResidentLink,
  removeResident,
} from "@/lib/data"
import { useComplianceInputs } from "@/lib/data/portfolio"
import { useManagerBuilding } from "@/lib/data/manager"
import { useBuildingScope } from "@/lib/data/use-building-scope"
import { ScopeNotice } from "@/components/screens/manager/scope-notice"
import { useAuth } from "@/lib/auth-context"
import { RequestInfoButton } from "@/components/screens/manager/request-info-button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { shortDate } from "@/lib/dates"
import type { ResidentLinkRow, ManagerPet } from "@/lib/data"
import { toast } from "sonner"
import { undoable } from "@/components/undoable"
import { notifyManagerQueueChanged } from "@/lib/data/manager-queue-live"
import { Search, UserMinus, Loader2, Dog, Cat, ChevronDown, Shield } from "lucide-react"
import { InitialAvatar } from "@/components/initial-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export function ManagerResidentsScreen() {
  const [search, setSearch] = useState("")
  const { data: allResidents, isLoading: residentsLoading, refetch } = useBuildingResidents()
  const { data: allPets } = useBuildingPets()
  const { data: allInputs } = useComplianceInputs()
  const { activeBuildingId } = useAuth()
  // Only the active building's people, and only their pets in it: someone who
  // lives in two of this manager's buildings is two rows, one per building.
  // Until the buildings are known the list waits (spinner) rather than
  // offering Approve and Remove on every building's residents.
  const { scope, loading: scopeLoading, showBuilding, activeName, notice, buildingName } = useBuildingScope()
  const residents = scope(allResidents)
  const buildingPets = scope(allPets)
  const complianceInputs = scope(allInputs)
  const isLoading = residentsLoading || scopeLoading
  const { data: building } = useManagerBuilding(activeBuildingId)
  const [busy, setBusy] = useState<string | null>(null)
  // Requests approved in the last few seconds: out of the list while the Undo
  // is up, written when it runs out.
  const [approvedIds, setApprovedIds] = useState<string[]>([])
  // Deny and remove each tell a person no, so each asks first (with room for
  // the reason they will read) instead of firing on the tap.
  const [confirming, setConfirming] = useState<{ kind: "deny" | "remove"; resident: ResidentLinkRow } | null>(null)
  // A dialog opened for one building's resident must not survive a switch to
  // another building, where that row is no longer on screen.
  const [scopedFor, setScopedFor] = useState(activeBuildingId)
  if (scopedFor !== activeBuildingId) {
    setScopedFor(activeBuildingId)
    setConfirming(null)
  }

  /**
   * What each resident still owes, from the same function their own card
   * reads — so the manager cannot see a different list to the resident, and
   * cannot ask for something this building does not require.
   */
  const gapsFor = (r: ResidentLinkRow) => {
    const theirPets = complianceInputs.filter((p) => p.ownerId === r.profileId)
    return computeComplianceGaps({
      phone: r.residentPhone,
      unitId: r.unit,
      hasBuilding: true,
      // Every resident in this list is in a building, so the address gap — which
      // only fires for standalone owners — can never apply here.
      hasAddress: true,
      rules: building?.rules ?? {},
      pets: theirPets.map((p) => ({
        id: p.petId,
        name: p.name,
        neutered: p.neutered,
        vaccinations: p.vax,
        documentKinds: p.docs.map((d) => d.kind),
        hasEmergencyContact: p.hasEmergencyContact,
      })),
    })
  }

  const match = (r: ResidentLinkRow) =>
    search === "" ||
    r.residentName.toLowerCase().includes(search.toLowerCase()) ||
    (r.residentEmail ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (r.unit ?? "").includes(search)

  const pending = residents.filter((r) => r.status === "pending" && !approvedIds.includes(r.linkId) && match(r))
  const members = residents.filter((r) => r.status === "approved" && match(r))

  /* Undoable for five seconds: the card leaves at once and the approval is
     written when the toast runs out, even if the manager has moved on. */
  function approve(linkId: string) {
    undoable("Resident approved", {
      hide: () => setApprovedIds((ids) => [...ids, linkId]),
      restore: () => setApprovedIds((ids) => ids.filter((id) => id !== linkId)),
      commit: async () => {
        const res = await approveResidentLink(linkId)
        if (!res.error) {
          refetch()
          notifyManagerQueueChanged()
        }
        return res
      },
    })
  }

  /** The confirmed deny or remove. A failure stays in the dialog, beside the reason. */
  async function decide(reason: string | null): Promise<{ error: string | null }> {
    if (!confirming) return { error: null }
    const { kind, resident } = confirming
    setBusy(resident.linkId)
    const fn = kind === "deny" ? denyResidentLink : removeResident
    const { error } = await fn(resident.linkId, reason ?? undefined)
    setBusy(null)
    if (error) return { error }
    toast.success(kind === "deny" ? "Request denied" : "Removed from building")
    refetch()
    notifyManagerQueueChanged()
    return { error: null }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Residents"
        subtitle={showBuilding ? activeName : null}
        largeTitle={false}
      />

      <div className="sticky top-16 z-30 bg-background px-4 pb-2">
        <div className="flex h-12 items-center gap-2.5 rounded-full border border-input bg-card px-4 focus-within:border-foreground">
          <Search className="h-4 w-4 flex-shrink-0 text-foreground" />
          <input
            type="text"
            placeholder="Search resident, email, or unit…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-body text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>
      </div>

      <main className="ios-scroll flex-1 px-4 pb-24 pt-2">
        <ScopeNotice notice={notice} className="mb-3" />
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Pending requests */}
            <section className="mb-6">
              <h2 className="mb-3 text-title text-foreground">
                Pending requests <span className="font-sans text-body font-normal text-muted-foreground">{pending.length}</span>
              </h2>
              {pending.length === 0 ? (
                <div className="rounded-lg border border-border bg-card p-5 text-body text-muted-foreground">
                  No pending requests
                </div>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {pending.map((r) => {
                    const gaps = gapsFor(r)
                    return (
                    <div key={r.linkId} className="flex flex-col rounded-lg border border-border bg-card p-4">
                      <div className="flex items-start gap-3">
                        <InitialAvatar name={r.residentName} />
                        <div className="min-w-0 flex-1">
                      <p className="text-body font-semibold text-foreground">{r.residentName}</p>
                      {showBuilding && buildingName(r.buildingId) && (
                        <p className="text-caption font-semibold text-muted-foreground">{buildingName(r.buildingId)}</p>
                      )}
                      <p className="truncate text-meta text-muted-foreground">{r.residentEmail || "—"}</p>
                      <p className="truncate text-meta text-muted-foreground">
                        Unit {r.unit ?? "not given"} · requested {shortDate(r.requestedAt)}
                      </p>
                        </div>
                      </div>

                      {/* What this request is still missing, so the decision to
                          approve is made with the gaps visible rather than
                          discovered afterwards. */}
                      <div className="mb-4 mt-3 flex flex-wrap items-center gap-1.5">
                        {gaps.length === 0 ? (
                          <Badge variant="success">All details provided</Badge>
                        ) : (
                          <>
                            {gaps.slice(0, 3).map((g) => (
                              <Badge key={`${g.id}:${g.petId ?? "self"}`} variant="neutral">
                                {g.label}
                              </Badge>
                            ))}
                            {gaps.length > 3 && (
                              <span className="text-caption text-muted-foreground">+{gaps.length - 3}</span>
                            )}
                          </>
                        )}
                        <span className="ml-auto">
                          <RequestInfoButton
                            resident={r}
                            missing={gaps.map((g) => (g.petName ? `${g.label} (${g.petName})` : g.label))}
                            onDone={refetch}
                          />
                        </span>
                      </div>

                      <div className="mt-auto flex flex-row-reverse gap-2">
                        <Button
                          className="flex-1"
                          size="sm"
                          onClick={() => approve(r.linkId)}
                          disabled={busy === r.linkId}
                          loading={busy === r.linkId}
                        >
                          Approve
                        </Button>
                        <Button
                          className="flex-1"
                          size="sm"
                          variant="secondary"
                          onClick={() => setConfirming({ kind: "deny", resident: r })}
                          disabled={busy === r.linkId}
                        >
                          Deny
                        </Button>
                      </div>
                    </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Members */}
            <section>
              <h2 className="mb-3 text-title text-foreground">
                Members <span className="font-sans text-body font-normal text-muted-foreground">{members.length}</span>
              </h2>
              {members.length === 0 ? (
                <div className="rounded-lg border border-border bg-card p-5 text-body text-muted-foreground">
                  No members yet
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border bg-card">
                  {members.map((r) => (
                    <MemberCard
                      key={r.linkId}
                      member={r}
                      pets={buildingPets.filter((p) => p.ownerId === r.profileId)}
                      buildingName={showBuilding ? buildingName(r.buildingId) : null}
                      busy={busy === r.linkId}
                      onRemove={() => setConfirming({ kind: "remove", resident: r })}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null)
        }}
        title={confirming ? confirmTitle(confirming.kind, confirming.resident, building?.name) : ""}
        description={
          confirming?.kind === "remove"
            ? "They lose access and must ask to rejoin."
            : "They're told the request wasn't approved, and can ask again."
        }
        confirmLabel={confirming?.kind === "remove" ? "Remove from building" : "Deny request"}
        tone="danger"
        reason={{ label: "Reason (the resident reads this)", required: false }}
        onConfirm={decide}
      />
    </div>
  )
}

/** "Remove Ana (Unit 4B) from Maple Court?" — who, where, so the wrong row is caught here. */
function confirmTitle(kind: "deny" | "remove", r: ResidentLinkRow, buildingName: string | undefined) {
  const who = r.unit ? `${r.residentName} (Unit ${r.unit})` : r.residentName
  if (kind === "deny") return `Deny ${who}'s request to join?`
  return `Remove ${who} from ${buildingName ?? "this building"}?`
}

function MemberCard({
  member,
  pets,
  busy,
  onRemove,
  buildingName,
}: {
  member: ResidentLinkRow
  pets: ManagerPet[]
  /** Set only for a manager of more than one building. */
  buildingName: string | null
  busy: boolean
  onRemove: () => void
}) {
  const [open, setOpen] = useState(false)
  const petCount = `${pets.length} pet${pets.length === 1 ? "" : "s"}`
  const missing = pets.reduce((sum, p) => sum + p.missing.length, 0)
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="grid w-full grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left md:grid-cols-[40px_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_16px]"
      >
        <InitialAvatar name={member.residentName} />
        <span className="min-w-0">
          <span className="block truncate text-body font-semibold text-foreground">{member.residentName}</span>
          <span className="block truncate text-meta text-muted-foreground">{member.residentEmail || "—"}</span>
          {buildingName && <span className="block truncate text-caption font-semibold text-muted-foreground">{buildingName}</span>}
          <span className="mt-0.5 block truncate text-meta text-muted-foreground md:hidden">
            {[member.unit ? `Unit ${member.unit}` : null, petCount].filter(Boolean).join(" · ")}
          </span>
        </span>
        <span className="hidden truncate text-body text-foreground md:block">{member.unit ? `Unit ${member.unit}` : "—"}</span>
        <span className="hidden truncate text-body text-foreground md:block">{pets.map((p) => p.name).join(", ") || petCount}</span>
        <span className="hidden md:block">
          {pets.length > 0 && (
            <Badge variant={missing === 0 ? "success" : "warning"}>
              {missing === 0 ? "Complete" : `${missing} missing`}
            </Badge>
          )}
        </span>
        <ChevronDown className={`h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 md:pl-17">
          {pets.length === 0 ? (
            <p className="truncate text-meta text-muted-foreground">No pets registered.</p>
          ) : (
            <div className="divide-y divide-border border-y border-border">
              {pets.map((p) => {
                const Icon = p.species === "dog" ? Dog : Cat
                // The words stay dark; the shield carries how compliant the pet is.
                const color =
                  p.compliancePct >= 100 ? "text-success" : p.compliancePct >= 50 ? "text-warning" : "text-destructive"
                return (
                  <div key={p.id} className="flex items-center gap-3 py-3">
                    <Icon className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-meta font-semibold text-foreground">{p.name}</p>
                      <p className="truncate text-caption text-muted-foreground">
                        {p.breed || "Pet"}
                        {p.missing.length ? ` · missing: ${p.missing.join(", ")}` : ""}
                      </p>
                    </div>
                    <span className="flex flex-shrink-0 items-center gap-1 text-caption font-semibold text-foreground">
                      <Shield className={`h-3.5 w-3.5 ${color}`} />
                      {p.compliancePct}%
                    </span>
                  </div>
                )
              })}
            </div>
          )}
          {/* In the expanded panel, labelled, rather than an icon beside the
              chevron where a tap meant for "open" could land on it. */}
          <Button className="mt-3" variant="secondary" onClick={onRemove} loading={busy}>
            {!busy && <UserMinus className="h-4 w-4 text-destructive" />}
            Remove from building
          </Button>
        </div>
      )}
    </div>
  )
}
