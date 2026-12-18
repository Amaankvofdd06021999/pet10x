"use client"

import { useAuth } from "@/lib/auth-context"
import { scopeToResolvedBuilding } from "@/lib/data/building-scope"
import { BellButton } from "@/components/bell-button"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { useState } from "react"
import { toast } from "sonner"
import { undoable } from "@/components/undoable"
import {
  approveResidentLink,
  denyResidentLink,
  useBuildingPets,
  useBuildingResidents,
  useUnreadNotificationCount,
  useViolations,
  type ResidentLinkRow,
} from "@/lib/data"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useComplianceInputs } from "@/lib/data/portfolio"
import { ArchivedBuildingBanner } from "@/components/screens/manager/archived-building-banner"
import { useManagerBuilding } from "@/lib/data/manager"
import { SetupCard } from "@/components/screens/manager/setup-card"
import { ComplianceReportScreen } from "@/components/screens/manager/compliance-report-screen"
import { NeedsYou } from "@/components/ui/needs-you"
import { queueItems } from "@/lib/data/manager-queue"
import { notifyManagerQueueChanged, useManagerQueueCounts } from "@/lib/data/manager-queue-live"
import { caseStageState } from "@/lib/data/status-map"
import { WORK_STATE_VARIANT } from "@/lib/work-state"
import { ChevronRight, Loader2, Megaphone, MessageSquare, Settings, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { InitialAvatar } from "@/components/initial-avatar"
import { StatStrip, StatTile } from "@/components/ui/stat-tile"
import { shortDate } from "@/lib/dates"

/**
 * Manager dashboard: what needs you first, then the people waiting, one strip
 * of numbers and the open cases. Compliance and the species count sit at the
 * bottom as reading, not as work.
 */

/* The tab bar already carries Residents, Violations and Approvals, so they are
   not repeated here. Community has no slot in the phone's tab bar; Incidents is
   kept for the managers who look for it here. */
const QUICK_ACTIONS = [
  { icon: Megaphone, label: "Incident Reports", screen: "incidents" },
  { icon: MessageSquare, label: "Community", screen: "community" },
] as const

/* A case's stage badge takes its colour from the shared status map
   (`caseStageState`), keyed on the stage enum there. */

const BAD_VAX = ["expired", "rejected"]

interface DashboardScreenProps {
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}

export function ManagerDashboardScreen({ onNavigate }: DashboardScreenProps) {
  const { user, activeBuildingId, personasStatus } = useAuth()
  const { data: building, isLoading: bLoading } = useManagerBuilding(activeBuildingId)
  const { data: allResidents, isLoading: rLoading, refetch } = useBuildingResidents()
  const [denying, setDenying] = useState<ResidentLinkRow | null>(null)
  const { data: allPets, isLoading: pLoading } = useBuildingPets()
  const { data: allInputs } = useComplianceInputs()
  const { data: allViolations } = useViolations()
  const unreadCount = useUnreadNotificationCount()
  const queue = useManagerQueueCounts()
  // Resident requests approved in the last few seconds: out of the list while
  // the Undo is up, written when it runs out.
  const [approvedIds, setApprovedIds] = useState<string[]>([])
  // The compliance report opens over the dashboard, as it does over Settings.
  const [showReport, setShowReport] = useState(false)

  // A manager may hold more than one building. Every number on this screen is
  // labelled as *this* building's, so scope to it rather than trusting RLS to
  // have returned exactly one building's worth of rows.
  //
  // While the building is still resolving, show nothing rather than a flash of
  // every building's rows. If it resolves to null the manager has no building,
  // so RLS-scoped rows are the honest fallback rather than a blank screen.
  // `scopeToResolvedBuilding` is that rule, built on the same `scopeToBuilding`
  // every other manager list uses, so there is one definition of "this building".
  const inBuilding = <T extends { buildingId: string | null }>(rows: T[]) =>
    scopeToResolvedBuilding(rows, building?.id ?? null, bLoading)
  const residents = inBuilding(allResidents)
  const pets = inBuilding(allPets)
  const violations = inBuilding(allViolations)
  const inputs = inBuilding(allInputs)

  const members = residents.filter((r) => r.status === "approved").length
  const pendingRows = residents.filter((r) => r.status === "pending" && !approvedIds.includes(r.linkId))
  const pending = pendingRows.length
  const dogs = pets.filter((p) => p.species === "dog").length
  const cats = pets.filter((p) => p.species === "cat").length
  const others = pets.length - dogs - cats
  const ownersWithPets = new Set(pets.map((p) => p.ownerId).filter(Boolean)).size
  const compliant = pets.filter((p) => p.compliancePct >= 100).length
  const needsAttention = pets.length - compliant
  const expiredDocs = inputs.filter((p) => p.vax.some((v) => BAD_VAX.includes(v.status))).length
  const avgCompliance = pets.length ? Math.round(pets.reduce((s, p) => s + p.compliancePct, 0) / pets.length) : 100
  const loading = rLoading || pLoading || bLoading

  /* Undoable for five seconds: the row leaves at once and the approval is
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

  /** A failure stays in the dialog, beside the reason. */
  async function deny(reason: string | null): Promise<{ error: string | null }> {
    if (!denying) return { error: null }
    const { error } = await denyResidentLink(denying.linkId, reason ?? undefined)
    if (error) return { error }
    toast.success("Request denied")
    refetch()
    notifyManagerQueueChanged()
    return { error: null }
  }

  const firstName = user?.name?.split(" ")[0]
  const n = (value: number) => (loading ? "–" : value)

  if (showReport && building) {
    return (
      <ComplianceReportScreen
        buildingId={building.id}
        buildingName={building.name}
        rules={building.rules}
        onBack={() => setShowReport(false)}
      />
    )
  }

  const needsYou = queueItems(queue, (target) =>
    onNavigate?.(target.screen, undefined, undefined, "tab" in target ? target.tab : undefined),
  )

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <IOSNavBar
        wrapTitle
        title={building?.name ?? user?.building ?? "Dashboard"}
        subtitle={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        rightAction={
          <div className="flex items-center gap-2">
            <BellButton unread={unreadCount} onClick={() => onNavigate?.("alerts")} />
            {/* Settings left the phone's tab bar for Incidents; it lives here.
                From md up the sidebar carries it. */}
            <button
              onClick={() => onNavigate?.("settings")}
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-muted md:hidden"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5 text-foreground" aria-hidden="true" />
            </button>
          </div>
        }
      />

      <main className="ios-scroll flex-1 px-4 pb-24 pt-3">
        {building?.archivedAt && (
          <section className="mb-5">
            <ArchivedBuildingBanner name={building.name} />
          </section>
        )}

        {/* What is waiting on the manager, across every queue: the first
            thing on the screen. Each row opens the tab its work is on. */}
        <NeedsYou
          className="mb-6"
          items={needsYou}
          // One row per queue (six at most), each opening its own tab, so
          // every queue shows: a "more" row could only point at one of them.
          max={needsYou.length}
          loading={queue.loading}
          emptyText={
            queue.failed.length > 0
              ? "Couldn't check every queue just now. Approvals, Residents and Violations each show their own."
              : "Nothing is waiting on you."
          }
        />

        {/* BM-8. For the ACTIVE building only, and not before the buildings are
            known: until then `building` may be the fallback's first building,
            and a code for the wrong one is worse than none. Keyed by building
            so a switch starts its checklist afresh. Once residents have joined
            it shrinks to the code. */}
        {personasStatus === "ready" && building && !building.archivedAt && (
          <SetupCard
            key={building.id}
            building={building}
            onNavigate={onNavigate}
            residentCount={rLoading ? null : members}
          />
        )}

        <div className="flex flex-col gap-8">
        {/* Awaiting approval: the one thing on this screen that is a job to
            do, so it comes first. Their name opens Residents, where what
            each person is still missing is on show. Above the numbers,
            which are reading, not work. */}
        {pending > 0 && (
          <section>
            <SectionHead
              title="Residents awaiting approval"
              note={`${pending} new application${pending === 1 ? "" : "s"}`}
              action="See all"
              onAction={() => onNavigate?.("residents")}
            />
            <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
              {pendingRows.slice(0, 4).map((r) => (
                <div key={r.linkId} className="flex flex-wrap items-center gap-x-3 gap-y-3 py-3.5">
                  <InitialAvatar name={r.residentName} />
                  <button onClick={() => onNavigate?.("residents")} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-body font-semibold text-foreground">{r.residentName}</span>
                    <span className="block truncate text-meta text-muted-foreground">
                      {`Unit ${r.unit ?? "not given"}, asked ${shortDate(r.requestedAt)}`}
                    </span>
                  </button>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1 sm:flex-none"
                      onClick={() => setDenying(r)}
                    >
                      Deny
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 sm:flex-none"
                      onClick={() => approve(r.linkId)}
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <StatStrip>
          <StatTile label="Total pets" value={n(pets.length)} hint={loading ? undefined : `${ownersWithPets} residents w/ pets`} />
          <StatTile
            label="Pending"
            value={n(pending)}
            tone={pending > 0 ? "warn" : "default"}
            hint={loading ? undefined : `${members} members`}
            onClick={() => onNavigate?.("residents")}
          />
          <StatTile
            label="Violations"
            value={n(violations.length)}
            tone={violations.length > 0 ? "bad" : "default"}
            hint={violations.length === 0 ? "No open violations" : "View all"}
            onClick={() => onNavigate?.("violations")}
          />
          {/* Opens the compliance report: who is missing what, and what has
              expired. It was a number with nowhere to go. */}
          <StatTile
            label="Expired docs"
            value={n(expiredDocs)}
            tone={expiredDocs > 0 ? "bad" : "default"}
            hint={loading ? undefined : `${compliant} compliant`}
            onClick={building ? () => setShowReport(true) : undefined}
          />
        </StatStrip>

        <section>
          <SectionHead
            title="Violation tracking"
            action={violations.length > 0 ? "View all" : undefined}
            onAction={() => onNavigate?.("violations")}
          />
          {loading ? (
            <Waiting />
          ) : violations.length === 0 ? (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
              <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
              <div>
                <p className="text-body font-semibold text-foreground">No open violations</p>
                <p className="text-meta text-muted-foreground">Reported incidents will appear here.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
              {violations.slice(0, 3).map((v) => (
                <button
                  key={v.id}
                  onClick={() => onNavigate?.("violations")}
                  className="flex w-full items-center gap-3 py-3 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body text-foreground first-letter:uppercase">{v.type}</span>
                    <span className="block truncate text-meta text-muted-foreground">{`${v.pet} · Unit ${v.unit}`}</span>
                  </span>
                  <Badge variant={WORK_STATE_VARIANT[caseStageState(v.stage)]}>{v.stageLabel}</Badge>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Phone only: from md up the sidebar carries every one of these. */}
        <section className="md:hidden">
          <SectionHead title="Quick actions" />
          <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
            {QUICK_ACTIONS.map(({ icon: Icon, label, screen }) => (
              <button
                key={label}
                onClick={() => onNavigate?.(screen)}
                className="flex min-h-13 w-full items-center gap-3 text-left"
              >
                <Icon className="h-5 w-5 flex-shrink-0 text-foreground" />
                <span className="flex-1 text-body text-foreground">{label}</span>
                <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        </section>

        {/* Reading, not work: at the bottom, side by side from lg. */}
        <div className="grid gap-8 border-t border-border pt-6 lg:grid-cols-2 lg:gap-12">
          <section>
            <SectionHead
              title="Building compliance"
              action={building ? "Compliance report" : undefined}
              onAction={() => setShowReport(true)}
            />
            <p className="flex items-baseline gap-2">
              <span className="font-headline text-display font-semibold tabular-nums text-foreground">
                {loading ? "–" : `${avgCompliance}%`}
              </span>
              <span className="text-meta text-muted-foreground">compliant</span>
            </p>
            <div className="my-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-foreground transition-all"
                style={{ width: `${loading ? 0 : Math.min(Math.max(avgCompliance, 0), 100)}%` }}
              />
            </div>
            <p className="text-meta text-muted-foreground">
              {pets.length === 0
                ? "No registered pets yet."
                : needsAttention === 0
                  ? "All registered pets are compliant."
                  : `${needsAttention} pet${needsAttention === 1 ? "" : "s"} need attention.`}
            </p>
          </section>

          <section className="border-t border-border pt-6 lg:border-t-0 lg:pt-0">
            <SectionHead title="Species breakdown" />
            {loading ? (
              <Waiting />
            ) : pets.length === 0 ? (
              <div>
                <p className="text-body font-semibold text-foreground">No registered pets yet</p>
                <p className="text-meta text-muted-foreground">Pets appear here once residents join and add them.</p>
              </div>
            ) : (
              <dl className="flex flex-col">
                <Count label="Dogs" value={dogs} />
                <Count label="Cats" value={cats} />
                {/* Only when there are any: the app registers seven species,
                    and a permanent zero would read as a bug. */}
                {others > 0 && <Count label="Other" value={others} />}
              </dl>
            )}
          </section>
        </div>
      </div>
      </main>

      <ConfirmDialog
        open={denying !== null}
        onOpenChange={(open) => {
          if (!open) setDenying(null)
        }}
        title={denying ? `Deny ${denying.unit ? `${denying.residentName} (Unit ${denying.unit})` : denying.residentName}'s request to join?` : ""}
        description="They're told the request wasn't approved, and can ask again."
        confirmLabel="Deny request"
        tone="danger"
        reason={{ label: "Reason (the resident reads this)", required: false }}
        onConfirm={deny}
      />
    </div>
  )
}

function SectionHead({
  title,
  note,
  action,
  onAction,
}: {
  title: string
  note?: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-title text-foreground">{title}</h2>
        {note && <p className="text-meta text-muted-foreground">{note}</p>}
      </div>
      {action && (
        <button
          onClick={onAction}
          className="-my-2 flex min-h-11 flex-shrink-0 items-center text-meta font-semibold text-foreground underline underline-offset-4"
        >
          {action}
        </button>
      )}
    </div>
  )
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between py-1.5 text-body">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums text-foreground">{value}</dd>
    </div>
  )
}

function Waiting() {
  return (
    <div className="flex justify-center rounded-lg border border-border bg-card py-8">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
  )
}
