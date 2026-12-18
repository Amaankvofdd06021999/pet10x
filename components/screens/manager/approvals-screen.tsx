"use client"

import { useState, type ReactNode } from "react"
import { IOSNavBar } from "@/components/ios-nav-bar"
import {
  useBuildingPets,
  useBuildingResidents,
  useDocumentsReview,
  type Registration,
  type ResidentLinkRow,
} from "@/lib/data"
import { useRegistrationsLive, decideRegistration } from "@/lib/data/manager-queues"
import {
  useOpenAccommodations,
  useClosedAccommodations,
  useAccommodationDocuments,
  decideAccommodation,
  verifyAccommodationDocument,
  type AccommodationRequestView,
} from "@/lib/data/accommodations-live"
import {
  checklistFor,
  missingRequired,
  allRequiredVerified,
  fileSize,
  ACCOMMODATION_TYPE_LABEL,
  STATUS_LABEL,
  type ChecklistItem,
} from "@/lib/data/accommodations"
import { AccommodationDocumentViewer } from "@/components/screens/manager/accommodation-document-viewer"
import { shortDate } from "@/lib/dates"
import { useOpenIncidents, type ManagerIncident } from "@/lib/data/incidents"
import { linkForPet } from "@/lib/data/pet-owner-link"
import { notifyManagerQueueChanged } from "@/lib/data/manager-queue-live"
import { RequestInfoButton, sendInfoRequest } from "@/components/screens/manager/request-info-button"
import { undoable } from "@/components/undoable"
import { PetDocumentReviewControls } from "@/components/screens/manager/pet-document-review"
import { SpeciesIcon } from "@/components/screens/shared/species-icon"
import { Spinner } from "@/components/ui/spinner"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { LoadError } from "@/components/ui/load-error"
import { EmptyState } from "@/components/ui/empty"
import { approvalsState, defaultApprovalsTab, refreshFailed, type ApprovalsTabId } from "@/lib/data/approvals-view"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useBuildingScope } from "@/lib/data/use-building-scope"
import { ScopeNotice } from "@/components/screens/manager/scope-notice"
import { toast } from "sonner"
import {
  CheckCircle2,
  XCircle,
  Clock,
  Shield,
  Scale,
  Heart,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Megaphone,
} from "lucide-react"
import { InitialAvatar } from "@/components/initial-avatar"
import { Badge } from "@/components/ui/badge"
import { DialogDescription, DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

type ApprovalTab = ApprovalsTabId

/** A row's building, as a small line under its title; only for a manager of more than one. */
function BuildingLine({ name }: { name: string | null }) {
  if (!name) return null
  return <p className="truncate text-meta text-muted-foreground">{name}</p>
}

/**
 * One tab's body: a spinner while loading, an error with Try again when the
 * query failed, the empty state only after a clean empty load, else the rows.
 * "Nothing pending" used to show in all three of the first states.
 */
function TabBody<T>({
  q,
  onRetry,
  empty,
  children,
}: {
  q: { data: T[]; isLoading: boolean; error: string | null }
  onRetry: () => void
  empty: ReactNode
  children: (rows: T[]) => ReactNode
}) {
  switch (approvalsState(q)) {
    case "loading":
      return <Spinner />
    case "error":
      return <LoadError message={q.error ?? "Something went wrong."} onRetry={onRetry} />
    case "empty":
      return <>{empty}</>
    case "ready":
      return (
        <>
          {refreshFailed(q) && (
            <p className="mb-2 text-caption text-muted-foreground" role="status">
              Couldn&apos;t refresh. Showing what loaded last.
            </p>
          )}
          {children(q.data)}
        </>
      )
  }
}

export function ManagerApprovalsScreen({
  onNavigate,
  initialTab,
}: {
  onNavigate?: (screen: string) => void
  /** Opens on this tab instead of the one that needs a decision first. */
  initialTab?: ApprovalTab
} = {}) {
  // null until the manager taps a tab: until then the screen opens on whatever
  // needs a decision, once every list has loaded to say what that is.
  const [pickedTab, setPickedTab] = useState<ApprovalTab | null>(null)
  const [expandedReg, setExpandedReg] = useState<string | null>(null)
  const [expandedAcc, setExpandedAcc] = useState<string | null>(null)
  // Every list is the active building's, scoped BEFORE anything is counted,
  // so a tab's count and the list under it are always the same rows.
  // Each also reads as loading until the buildings are known, so the tabs
  // show their spinner rather than every building's rows with live buttons.
  const { activeBuildingId, scopeQuery, showBuilding, activeName, notice, buildingName } = useBuildingScope()
  const labelFor = (id: string | null, joined?: string | null) => (showBuilding ? buildingName(id, joined) : null)
  const regsLive = scopeQuery(useRegistrationsLive())
  // Registrations approved in the last few seconds: off the list while the
  // Undo is up, written when it runs out.
  const [approvedIds, setApprovedIds] = useState<string[]>([])
  const regsQ = { ...regsLive, data: regsLive.data.filter((r) => !approvedIds.includes(r.id)) }
  const accQ = scopeQuery(useOpenAccommodations())
  const docsQ = scopeQuery(useDocumentsReview())
  const incQ = scopeQuery(useOpenIncidents())
  const { data: registrations, refetch: refetchRegs } = regsQ
  const { data: accommodations, refetch: refetchAcc } = accQ
  const { data: documentsReview, refetch: refetchDocs } = docsQ
  const { data: incidents, refetch: refetchIncidents } = incQ
  // The registration whose decision is in flight, so its buttons cannot be
  // pressed twice — a second press would only earn "already decided".
  const [regBusy, setRegBusy] = useState<string | null>(null)
  // The registration the deny dialog is open for.
  const [denying, setDenying] = useState<{ id: string; name: string } | null>(null)
  // A registration approved with documents still missing asks first.
  const [approvingMissing, setApprovingMissing] = useState<{ id: string; name: string; missing: string[] } | null>(
    null,
  )
  /* The owner's resident link for each pet, so "Request info" can reach them:
     the request is keyed on the link, and a registration row is a pet. */
  const { data: buildingPets } = useBuildingPets()
  const { data: links } = useBuildingResidents()
  const askFor = (petId: string, petName: string) => {
    const link = linkForPet(petId, buildingPets, links)
    const pet = buildingPets.find((p) => p.id === petId)
    return link && pet ? { link, missing: pet.missing.map((m) => `${m} (${petName})`) } : null
  }
  // Switching building swaps every list, so a dialog or an expanded card for a
  // row that just left the screen is closed with it. The tab the manager
  // picked is kept.
  const [scopedFor, setScopedFor] = useState(activeBuildingId)
  if (scopedFor !== activeBuildingId) {
    setScopedFor(activeBuildingId)
    setDenying(null)
    setApprovingMissing(null)
    setExpandedReg(null)
    setExpandedAcc(null)
  }

  /* Undoable for five seconds: the card leaves at once and the approval is
     written when the toast runs out, even if the manager has moved on. A
     refusal puts the card back with the reason. */
  function approveRegistration(id: string, name: string) {
    undoable(`${name} approved`, {
      hide: () => setApprovedIds((ids) => [...ids, id]),
      restore: () => setApprovedIds((ids) => ids.filter((x) => x !== id)),
      commit: async () => {
        const res = await decideRegistration(id, true)
        if (!res.error) {
          refetchRegs()
          notifyManagerQueueChanged()
        }
        return res
      },
    })
  }

  /** One rule for every card: approving with something missing asks first. */
  function askToApprove(reg: Pick<Registration, "id" | "name" | "documents">) {
    const missing = Object.entries(reg.documents)
      .filter(([, ok]) => !ok)
      .map(([key]) => key.replace(/([A-Z])/g, " $1"))
    if (missing.length > 0) setApprovingMissing({ id: reg.id, name: reg.name, missing })
    else approveRegistration(reg.id, reg.name)
  }

  // Accommodations and Incidents are loaded as their OPEN rows only (a status
  // list sent to the database), so each tab's count, its Open list and the
  // work-queue are the same rows. Closed is fetched on demand inside the tab.
  const allLoaded = !(regsQ.isLoading || accQ.isLoading || docsQ.isLoading || incQ.isLoading)
  // Chosen ONCE, the first time every list has loaded. Re-deriving it on each
  // render would move the manager off the tab they are working in whenever a
  // refetch changes which list is first non-empty (approving the last
  // registration, say).
  //
  // Latched per building: switching the active building is a different set of
  // lists, so the choice is made again from that building's counts.
  const [latched, setLatched] = useState<{ buildingId: string | null; tab: ApprovalTab } | null>(null)
  if (allLoaded && (latched === null || latched.buildingId !== activeBuildingId)) {
    setLatched({
      buildingId: activeBuildingId,
      tab: defaultApprovalsTab({
        registrations: registrations.length,
        documents: documentsReview.length,
        accommodations: accommodations.length,
        incidents: incidents.length,
      }),
    })
  }
  const latchedTab = latched?.buildingId === activeBuildingId ? latched.tab : null
  const activeTab: ApprovalTab = pickedTab ?? initialTab ?? latchedTab ?? "registrations"
  const setActiveTab = setPickedTab
  // Every count is derived. These were hardcoded 3 / 2 / 4 while the lists
  // beneath them came from live queries, so a tab could advertise rows that
  // did not exist — and did, on every empty building.
  const TABS: { id: ApprovalTab; label: string; count: number }[] = [
    { id: "registrations", label: "Registrations", count: registrations.length },
    { id: "documents", label: "Documents", count: documentsReview.length },
    { id: "accommodations", label: "Accommodations", count: accommodations.length },
    { id: "incidents", label: "Incidents", count: incidents.length },
  ]
  // A count is only a count once its list has loaded; "(0)" beside a tab that
  // is still loading, or failed, would say there is nothing there.
  const tabReady: Record<ApprovalTab, boolean> = {
    registrations: approvalsState(regsQ) !== "loading" && approvalsState(regsQ) !== "error",
    documents: approvalsState(docsQ) !== "loading" && approvalsState(docsQ) !== "error",
    accommodations: approvalsState(accQ) !== "loading" && approvalsState(accQ) !== "error",
    incidents: approvalsState(incQ) !== "loading" && approvalsState(incQ) !== "error",
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Approvals"
        subtitle={showBuilding ? activeName : null}
        largeTitle={false}
      />

      <div className="sticky top-16 z-30 bg-background px-4 pb-4">
        <SegmentedTabs
          label="Approvals"
          active={activeTab}
          onChange={setActiveTab}
          tabs={TABS.map((t) => ({ ...t, count: tabReady[t.id] ? t.count : undefined }))}
        />
      </div>

      <main className="ios-scroll flex-1 px-4 pb-24">
        <ScopeNotice notice={notice} className="mb-3" />
        {/* Incidents — where guest and resident reports land for triage. Keyed
            on the building so a switch remounts it on Open. */}
        {activeTab === "incidents" && (
          <IncidentsTab q={incQ} refetch={refetchIncidents} onNavigate={onNavigate} />
        )}

        {/* Registrations Tab */}
        {activeTab === "registrations" && (
          <TabBody
            q={regsQ}
            onRetry={refetchRegs}
            empty={
              <EmptyState
                title="No registrations waiting"
                detail="New pet registrations from residents will appear here."
              />
            }
          >
            {(rows) => (
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {rows.map((reg) => {
              // The first one starts open: it is the next decision to make.
              const isOpen = (expandedReg ?? rows[0].id) === reg.id
              const ask = askFor(reg.id, reg.name)
              return (
                <div key={reg.id} className="overflow-hidden rounded-lg border border-border bg-card">
                  <button
                    onClick={() => setExpandedReg(isOpen ? "" : reg.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center gap-4 p-5 text-left"
                  >
                    {reg.photo ? (
                      <InitialAvatar name={reg.name} src={reg.photo} size={72} />
                    ) : (
                      <span className="flex h-[72px] w-[72px] flex-shrink-0 items-center justify-center rounded-full bg-muted">
                        <SpeciesIcon species={reg.species} />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-headline text-heading font-semibold text-foreground">{reg.name}</span>
                      <span className="block text-meta text-muted-foreground">{reg.breed}, {reg.weight}, {reg.age}</span>
                      <span className="block text-meta text-muted-foreground">{reg.resident}, Unit {reg.unit}</span>
                      <BuildingLine name={labelFor(reg.buildingId)} />
                    </span>
                    {isOpen ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5">
                      <p className="text-meta text-muted-foreground">Submitted by {reg.resident} on {reg.submitted}</p>

                      {reg.flags.map((flag, i) => (
                        <p key={i} className="mt-3 flex items-start gap-3 text-body text-foreground">
                          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-foreground" />
                          {flag}
                        </p>
                      ))}

                      <p className="mt-5 text-body font-semibold text-foreground">Documents</p>
                      <div className="mb-5 divide-y divide-border">
                        {Object.entries(reg.documents).map(([key, ok]) => (
                          <div key={key} className="flex items-center justify-between gap-3 py-3">
                            <span className="text-body text-foreground first-letter:uppercase">{key.replace(/([A-Z])/g, " $1")}</span>
                            <Badge variant={ok ? "success" : "danger"}>{ok ? "On file" : "Missing"}</Badge>
                          </div>
                        ))}
                      </div>

                      {/* Actions. A deny needs a reason the owner reads — the
                          function refuses one without (20261015000001) — so it
                          asks first instead of firing on the tap. Approve is
                          on the right, as on every card. */}
                      <div className="flex flex-wrap items-center gap-3">
                        {/* "Request info" is back. It was removed because this
                            row is a PET and /api/manager/request-info is keyed
                            on `resident_links.id`, which the registration query
                            does not carry. The owner's link is now resolved
                            from the building's pets and resident links, the
                            same lists the Residents screen reads
                            (`linkForPet`). Where no link resolves (still
                            loading, or none in this building) the button is
                            not offered rather than offered broken. */}
                        {ask && (
                          <RequestInfoButton
                            resident={ask.link}
                            missing={ask.missing}
                            label="Request info"
                          />
                        )}
                        <Button
                          className="flex-1"
                          variant="secondary"
                          onClick={() => setDenying({ id: reg.id, name: reg.name })}
                          disabled={regBusy === reg.id}
                        >
                          Deny
                        </Button>
                        <Button
                          className="flex-1"
                          onClick={() => askToApprove(reg)}
                          disabled={regBusy === reg.id}
                        >
                          Approve
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
            )}
          </TabBody>
        )}

        <ConfirmDialog
          open={denying !== null}
          onOpenChange={(open) => {
            if (!open) setDenying(null)
          }}
          title={`Deny ${denying?.name ?? "this pet"}'s registration?`}
          description="The owner is told it wasn't approved, with your reason, and can apply again."
          confirmLabel="Deny registration"
          tone="danger"
          reason={{ label: "Reason (the owner reads this)", required: true }}
          onConfirm={async (reason) => {
            if (!denying) return { error: null }
            const { id, name } = denying
            setRegBusy(id)
            const { error } = await decideRegistration(id, false, reason ?? undefined)
            setRegBusy(null)
            if (error) return { error }
            toast(`${name} denied`)
            refetchRegs()
            notifyManagerQueueChanged()
            return { error: null }
          }}
        />

        <ApproveWithMissingDialog
          target={approvingMissing}
          ask={approvingMissing ? askFor(approvingMissing.id, approvingMissing.name) : null}
          onClose={() => setApprovingMissing(null)}
          onApprove={(id, name) => approveRegistration(id, name)}
        />

        {/* Accommodations Tab — every control reaches the database, and every
            state shown is derived from a row that exists. See AccommodationsTab. */}
        {/* Keyed on the building: the open card (and any decision sheet in it)
            lives inside the tab, so a building switch remounts it closed. */}
        {activeTab === "accommodations" && (
          <AccommodationsTab
            key={activeBuildingId ?? "all"}
            q={accQ}
            refetch={() => {
              refetchAcc()
              notifyManagerQueueChanged()
            }}
            labelFor={labelFor}
          />
        )}

        {/* Documents Tab */}
        {activeTab === "documents" && (
          <TabBody
            q={docsQ}
            onRetry={refetchDocs}
            empty={
              <EmptyState
                title="No documents waiting"
                detail="New uploads and expiring records will show up here."
              />
            }
          >
            {(rows) => (
          <div>
            <p className="mb-3 text-meta text-muted-foreground">
              Documents awaiting your verdict — approved or rejected ones leave this list
            </p>
            <div className="divide-y divide-border rounded-lg border border-border bg-card px-5">
            {rows.map((doc) => (
              <div key={doc.id} className="flex flex-col gap-3 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-body font-semibold text-foreground">{doc.type}</p>
                    <p className="text-meta text-muted-foreground">{doc.pet}, Unit {doc.unit}</p>
                    <BuildingLine name={labelFor(doc.buildingId)} />
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end">
                    <Badge variant={doc.status === "expiring" ? "warning" : "info"}>
                      {doc.status === "expiring" ? "Expiring" : "To review"}
                    </Badge>
                    <p className="text-meta text-muted-foreground">{doc.expiring}</p>
                  </div>
                </div>
                <PetDocumentReviewControls
                  doc={doc}
                  onDone={() => {
                    refetchDocs()
                    notifyManagerQueueChanged()
                  }}
                />
              </div>
            ))}
            </div>
          </div>
            )}
          </TabBody>
        )}
      </main>
    </div>
  )
}

/**
 * Approving a registration with documents still missing. It used to go through
 * on the tap, while an accommodation request with a gap could not be approved
 * at all; now both ask. The manager may still approve, or ask the owner for
 * what is missing instead.
 */
function ApproveWithMissingDialog({
  target,
  ask,
  onClose,
  onApprove,
}: {
  target: { id: string; name: string; missing: string[] } | null
  /** The owner's link and what their building's rules say is missing; null when no link resolves. */
  ask: { link: ResidentLinkRow; missing: string[] } | null
  onClose: () => void
  onApprove: (id: string, name: string) => void
}) {
  const n = target?.missing.length ?? 0
  async function requestInfo() {
    if (!target || !ask) return
    // What the rules say is missing, else what this card shows as missing.
    const missing = ask.missing.length > 0 ? ask.missing : target.missing.map((m) => `${m} (${target.name})`)
    onClose()
    const { error, emailed } = await sendInfoRequest(ask.link.linkId, missing)
    if (error) return toast.error("Couldn't send", { description: error })
    toast.success(`Asked ${ask.link.residentName}`, {
      description: emailed ? "Sent in the app and by email." : "Sent in the app.",
    })
  }
  return (
    <ConfirmDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={`Approve with ${n} missing document${n === 1 ? "" : "s"}?`}
      description={
        target
          ? `${target.name}'s registration has nothing on file for: ${target.missing.join(", ")}. Approve it now, or ask the owner for ${n === 1 ? "it" : "them"} first.`
          : ""
      }
      confirmLabel="Approve"
      secondaryAction={ask ? { label: "Request info", onClick: () => void requestInfo() } : undefined}
      onConfirm={async () => {
        if (target) onApprove(target.id, target.name)
        return { error: null }
      }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Accommodations                                                      */
/* ------------------------------------------------------------------ */

type ClosedQuery<T> = {
  data: T[]
  isLoading: boolean
  isLoadingMore: boolean
  error: string | null
  hasMore: boolean
  loadMore: () => void
  refetch: () => void
}

/**
 * Open / Closed switch for a worklist tab. Open is what waits on the manager;
 * Closed is the last 90 days, with the rest behind "Show older".
 */
function OpenClosedSwitch({
  label,
  view,
  onChange,
  openCount,
}: {
  label: string
  view: "open" | "closed"
  onChange: (v: "open" | "closed") => void
  /** Undefined until the list has loaded: "(0)" over a spinner would say nothing is waiting. */
  openCount: number | undefined
}) {
  return (
    <SegmentedTabs
      label={label}
      active={view}
      onChange={onChange}
      tabs={[
        { id: "open", label: "Open", count: openCount },
        { id: "closed", label: "Closed" },
      ]}
    />
  )
}

/** The Closed list's body: the 90-day empty state, rows, and the "Show older" page. */
function ClosedBody<T>({ q, children }: { q: ClosedQuery<T>; children: (rows: T[]) => ReactNode }) {
  const older = q.hasMore ? (
    <div className="mt-3 flex justify-center">
      <Button variant="secondary" loading={q.isLoadingMore} onClick={q.loadMore}>
        Show older
      </Button>
    </div>
  ) : null
  return (
    <TabBody
      q={q}
      onRetry={q.refetch}
      empty={
        <>
          <EmptyState title="Nothing closed in the last 90 days." />
          {older}
        </>
      }
    >
      {(rows) => (
        <>
          {children(rows)}
          {older}
        </>
      )}
    </TabBody>
  )
}

/**
 * Incidents are worked in one place: the Incidents screen. They used to be
 * acted on here too, and from Violations, each with its own buttons and
 * colours, so the same report could be dismissed three different ways. This
 * tab now only says how many are open and opens that screen.
 */
function IncidentsTab({
  q,
  refetch,
  onNavigate,
}: {
  q: { data: ManagerIncident[]; isLoading: boolean; error: string | null }
  refetch: () => void
  onNavigate?: (screen: string) => void
}) {
  const open = q.data.length
  const openIncidents = onNavigate && (
    <Button size="sm" onClick={() => onNavigate("incidents")}>
      Open incidents
    </Button>
  )
  return (
    <TabBody
      q={q}
      onRetry={refetch}
      empty={
        <EmptyState
          title="Nothing waiting."
          action={
            onNavigate && (
              <Button variant="link" size="sm" onClick={() => onNavigate("incidents")}>
                Incident reports
              </Button>
            )
          }
        />
      }
    >
      {() => (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-5">
          <Megaphone className="h-5 w-5 flex-shrink-0 text-foreground" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold text-foreground">
              {open} open incident{open === 1 ? "" : "s"}
            </p>
            <p className="text-meta text-muted-foreground">
              Acknowledge, investigate, escalate or resolve them on the Incidents screen.
            </p>
          </div>
          {openIncidents}
        </div>
      )}
    </TabBody>
  )
}

/**
 * WHAT THIS REPLACED.
 *
 * The old tab rendered `Object.entries(acc.documents)` — four booleans, two of
 * them LITERAL `true` at their producer — so every manager saw green ticks for
 * an ESA letter and a vaccination record that nobody had uploaded and nobody
 * could have. Beneath them sat three buttons that called a bare `.update()` and
 * toasted "Decision logged for the audit trail". There was no audit row, no
 * notification, and no column to record why.
 *
 * Now: `checklistFor` derives every state from documents that exist,
 * `manager_decide_accommodation` writes the audit row and the notification, and
 * a denial cannot be submitted without a reason — asked for by the sheet, and
 * enforced by a CHECK constraint underneath it, so the two cannot disagree.
 *
 * `legal_note` is rendered as SHARED guidance, not as private counsel.
 * `accom_select` admits `resident_id = auth.uid()`, so the resident can read
 * that column today and nothing in this phase changed that. Labelling it
 * "private" would be this screen making a false statement about the database.
 */
function AccommodationsTab({
  q,
  refetch,
  labelFor,
}: {
  q: { data: AccommodationRequestView[]; isLoading: boolean; error: string | null }
  refetch: () => void
  labelFor: (buildingId: string | null) => string | null
}) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const [view, setView] = useState<"open" | "closed">("open")
  const { activeBuildingId, scopeQuery } = useBuildingScope()
  // Not fetched until Closed is picked; picking it again reloads it.
  const closedRaw = useClosedAccommodations(view === "closed", activeBuildingId)
  const closedQ = { ...scopeQuery(closedRaw), isLoadingMore: closedRaw.isLoadingMore, hasMore: closedRaw.hasMore, loadMore: closedRaw.loadMore, refetch: closedRaw.refetch }

  const cards = (requests: AccommodationRequestView[]) => (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      {requests.map((req) => (
        <AccommodationCard
          key={req.id}
          request={req}
          isOpen={expanded === req.id}
          onToggle={() => setExpanded(expanded === req.id ? null : req.id)}
          refetch={() => {
            refetch()
            if (view === "closed") closedRaw.refetch()
          }}
          buildingName={labelFor(req.buildingId)}
        />
      ))}
    </div>
  )

  return (
    <div className="flex flex-col gap-4">
      <OpenClosedSwitch label="Accommodation view" view={view} onChange={setView} openCount={approvalsState(q) === "loading" || approvalsState(q) === "error" ? undefined : q.data.length} />
      {view === "open" ? (
        <TabBody q={q} onRetry={refetch} empty={<EmptyState title="Nothing waiting." />}>
          {cards}
        </TabBody>
      ) : (
        <ClosedBody q={closedQ}>{cards}</ClosedBody>
      )}
    </div>
  )
}

const CHECK_WORD: Record<ChecklistItem["state"], string> = {
  verified: "Verified",
  provided: "Provided, not yet verified",
  rejected: "Rejected",
  missing: "Not provided",
}
/* `animal_desc` is not a document and cannot be verified — there is no file to
 * open and no verdict to record. It read "Provided, not yet verified", which
 * described a review step that does not exist and cannot be completed, leaving
 * a manager looking for a control that was never there. */
const DESC_WORD: Record<ChecklistItem["state"], string> = {
  verified: "Provided",
  provided: "Provided",
  rejected: "Provided",
  missing: "Not provided",
}

const ACCOM_VARIANT: Record<AccommodationRequestView["status"], "idle" | "warning" | "success" | "danger"> = {
  draft: "idle",
  pending: "warning",
  approved: "success",
  denied: "danger",
  info_requested: "warning",
  withdrawn: "idle",
}

function AccommodationCard({
  request,
  isOpen,
  onToggle,
  refetch,
  buildingName,
}: {
  request: AccommodationRequestView
  isOpen: boolean
  onToggle: () => void
  refetch: () => void
  buildingName: string | null
}) {
  /* The documents are fetched only for the card that is open. A manager's queue
     can hold dozens of requests, and a doctor's letter is not something to
     prefetch for every one of them on the chance somebody expands it. */
  const { data: documents, refetch: refetchDocs } = useAccommodationDocuments(isOpen ? request.id : undefined)
  const [viewing, setViewing] = useState<string | null>(null)
  const [decision, setDecision] = useState<null | "approved" | "denied" | "info_requested">(null)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)

  const items = checklistFor({ type: request.type, animalDesc: request.animalDesc }, documents)
  const missing = missingRequired(items)
  // UI-ONLY. `manager_decide_accommodation` has no all-verified gate and will
  // approve a request whose documents nobody ticked. The RPC is the authority;
  // this is the screen declining to make the decision easy to take blind. See
  // the note above `allRequiredVerified` in lib/data/accommodations.ts.
  const readyToApprove = allRequiredVerified(items)
  const isOpenRequest = request.status === "pending" || request.status === "info_requested"
  const viewingDoc = documents.find((d) => d.id === viewing) ?? null

  async function runDecision(outcome: "approved" | "denied" | "info_requested", text: string) {
    setBusy(true)
    const res = await decideAccommodation(request.id, outcome, text || undefined)
    setBusy(false)
    if (!res.ok) return toast.error("That decision didn't go through", { description: res.error ?? undefined })
    setDecision(null)
    setNote("")
    toast.success(
      outcome === "approved" ? "Accommodation approved" : outcome === "denied" ? "Accommodation denied" : "More information requested",
      {
        description: res.petRegistrationApproved
          ? "The resident has been notified, and the named pet is now registered."
          : "The resident has been notified.",
      },
    )
    refetch()
    refetchDocs()
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-start gap-4 p-5 text-left"
      >
        <span className="mt-0.5 flex-shrink-0">{request.type === "esa" ? <Heart className="h-5 w-5 text-foreground" /> : <Shield className="h-5 w-5 text-foreground" />}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <p className="text-body font-semibold text-foreground break-words">
              {ACCOMMODATION_TYPE_LABEL[request.type]}
            </p>
            <Badge variant={ACCOM_VARIANT[request.status]}>{STATUS_LABEL[request.status]}</Badge>
          </div>
          <p className="text-meta text-muted-foreground break-words">
            {/* Three different facts, said as three different things. A request
                may name no pet at all; it may name one whose record this
                manager cannot read (measured: a live MCR request names a pet
                whose `building_id` is null, so `manages_building` is false and
                `pets_select` returns nothing); or it may name one they can.
                Rendering the middle case as "No pet named" would be this screen
                asserting something about the request that is not true — the
                same shape as `emergency_directory` documenting that it withheld
                medical history while returning it. */}
            {request.petName ?? (request.petId ? "Names a pet you can't open" : "No pet named")} &middot; Unit{" "}
            {request.unit}
          </p>
          <BuildingLine name={buildingName} />
        </div>
        {isOpen ? (
          <ChevronUp className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
        )}
      </button>

      {isOpen && (
        <div className="px-5 pb-5">
          <p className="mb-2 text-meta text-muted-foreground break-words">
            {request.residentName}
            {request.submittedAt ? ` · submitted ${shortDate(request.submittedAt)}` : ""}
            {request.withdrawnAt ? ` · withdrawn ${shortDate(request.withdrawnAt)}` : ""}
          </p>

          {request.animalDesc && (
            <div className="mb-3 rounded-md border border-border p-4">
              <p className="text-meta font-semibold text-muted-foreground">In the resident&apos;s words</p>
              {/* break-words, not pre-wrap alone. `whitespace-pre-wrap` wraps at
                  spaces only, and Phase 6 clipped 3526px of a resident's text
                  out of view because the clipping ancestor is overflow-x:auto. */}
              <p className="mt-1 whitespace-pre-wrap break-words text-meta text-foreground">
                {request.animalDesc}
              </p>
            </div>
          )}

          {request.legalNote && (
            <div className="mb-3 rounded-md border border-border p-4">
              <div className="flex items-start gap-2">
                <Scale className="mt-0.5 h-4 w-4 flex-shrink-0 text-foreground" />
                <div className="min-w-0">
                  <p className="text-meta font-semibold text-foreground">Guidance (the resident can read this)</p>
                  <p className="mt-0.5 break-words text-meta text-foreground">{request.legalNote}</p>
                </div>
              </div>
            </div>
          )}

          <p className="mb-1.5 text-meta font-semibold text-foreground">Documentation</p>
          <div className="mb-4 divide-y divide-border">
            {items.map((item) => {
              const doc = item.documentId ? documents.find((d) => d.id === item.documentId) : undefined
              return (
                <div key={item.kind} className="py-3">
                  <div className="flex items-start gap-3">
                    {item.state === "verified" ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
                    ) : item.state === "rejected" ? (
                      <XCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-destructive" />
                    ) : item.state === "provided" ? (
                      <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-body text-foreground">
                        {item.label}
                        {item.required ? "" : " (optional)"}
                      </p>
                      <p className={`text-meta ${item.state === "missing" ? "text-muted-foreground" : "text-foreground"}`}>
                        {item.kind === "animal_desc" ? DESC_WORD[item.state] : CHECK_WORD[item.state]}
                      </p>
                      {doc && (
                        <p className="mt-0.5 break-words text-meta text-muted-foreground">
                          {doc.label ?? "Untitled"} &middot; {fileSize(doc.sizeBytes)}
                          {doc.uploadedAt ? ` · ${shortDate(doc.uploadedAt)}` : ""}
                        </p>
                      )}
                    </div>
                    {doc && doc.storagePath && (
                      <Button size="sm" variant="secondary" className="flex-shrink-0" onClick={() => setViewing(doc.id)}>
                        Open
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {isOpenRequest ? (
            <>
              {!readyToApprove && (
                <p className="mb-2 break-words text-meta text-muted-foreground">
                  {missing.length > 0
                    ? `Approve is unavailable until this is provided: ${missing.join(", ")}.`
                    : "Approve is unavailable until every required document is verified. Open each one and record a verdict."}
                </p>
              )}
              {/* Approve on the right, as on every card. */}
              <div className="flex flex-wrap gap-2">
                {/* Was "Verify Docs". It never verified anything — it set
                    info_requested. Renamed to what it does, and it now carries
                    the note that makes "we need more" actionable. */}
                <Button
                  className="flex-1"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setDecision("info_requested")}
                >
                  Request more information
                </Button>
                <Button
                  className="flex-1"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setDecision("denied")}
                >
                  Deny
                </Button>
                <Button
                  className="flex-1"
                  disabled={!readyToApprove || busy}
                  onClick={() => runDecision("approved", "")}
                >
                  Approve
                </Button>
              </div>
            </>
          ) : (
            <div className="rounded-md border border-border p-4">
              <p className="text-meta font-semibold text-muted-foreground">
                {STATUS_LABEL[request.status]}
                {request.decidedAt ? ` · ${shortDate(request.decidedAt)}` : ""}
              </p>
              {request.decisionNote && (
                <p className="mt-1 whitespace-pre-wrap break-words text-meta text-foreground">
                  {request.decisionNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {viewingDoc && (
        <AccommodationDocumentViewer
          document={viewingDoc}
          onClose={() => setViewing(null)}
          onVerdict={async (verified, verdictNote) => {
            const res = await verifyAccommodationDocument(viewingDoc.id, verified, verdictNote || undefined)
            if (!res.ok) {
              toast.error("That verdict didn't save", { description: res.error ?? undefined })
              return
            }
            toast.success(verified ? "Document verified" : "Document rejected")
            setViewing(null)
            refetchDocs()
          }}
        />
      )}

      {decision && (
        <DecisionSheet
          outcome={decision}
          note={note}
          setNote={setNote}
          busy={busy}
          onCancel={() => {
            setDecision(null)
            setNote("")
          }}
          onSubmit={() => runDecision(decision, note)}
        />
      )}
    </div>
  )
}

/**
 * The reason sheet.
 *
 * A DENIAL CANNOT BE SUBMITTED WITHOUT ONE, and that is asked for here rather
 * than discovered as an error. The database says the same thing —
 * `accommodation_requests_denial_note_ck`, and `note_required` from the RPC —
 * so this control cannot be the only thing standing between a manager and an
 * unreasoned denial, and it is not pretending to be.
 *
 * The blank test is `/\S/`, matching `public.text_present`. A note of "\n\n"
 * would otherwise pass here and be refused there.
 */
function DecisionSheet({
  outcome,
  note,
  setNote,
  busy,
  onCancel,
  onSubmit,
}: {
  outcome: "approved" | "denied" | "info_requested"
  note: string
  setNote: (v: string) => void
  busy: boolean
  onCancel: () => void
  onSubmit: () => void
}) {
  const needsNote = outcome === "denied"
  const hasNote = /\S/.test(note)
  return (
    // Escape and a tap outside cancel it — not while the decision is saving.
    <DialogLayer
      open
      onOpenChange={(next) => {
        if (!next && !busy) onCancel()
      }}
      described
      overlayClassName="flex items-end justify-center bg-black/50 sm:items-center"
      className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-lg bg-card p-5 sm:rounded-lg"
    >
          <DialogTitle className="text-title font-semibold leading-normal text-foreground">
            {outcome === "denied" ? "Deny this request" : "Ask for more information"}
          </DialogTitle>
          <DialogDescription className="mt-1 break-words text-meta text-muted-foreground">
            {outcome === "denied"
              ? "The reasoning is what defends this decision. The resident will be able to read it."
              : "Say what is still needed. The resident will be able to read it."}
          </DialogDescription>
          <label htmlFor="accom-decision-note" className="mt-3 mb-1 block text-meta font-semibold text-foreground">
            {needsNote ? "Reason (required)" : "What is needed"}
          </label>
          <Textarea
            id="accom-decision-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
          />
          <div className="mt-3 flex gap-2">
            <Button className="flex-1" variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={onSubmit} disabled={needsNote && !hasNote} loading={busy}>
              {outcome === "denied" ? "Deny" : "Send"}
            </Button>
          </div>
    </DialogLayer>
  )
}
