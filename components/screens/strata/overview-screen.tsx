"use client"

import { useMemo } from "react"
import { useBuildingPets, useViolations } from "@/lib/data"
import { useOutstandingFines } from "@/lib/data/portfolio"
import { finesTone } from "@/lib/data/strata-scope"
import type { NeedsYouItem } from "@/lib/needs-you"
import { NeedsYou } from "@/components/ui/needs-you"
import { useStrata } from "./portal-context"
import { actionsFor, useQueueActions } from "./queue-screen"
import {
  StatStrip,
  StatTile,
  LoadError,
  Spinner,
  buildingState,
  STATE_LABEL,
  STATE_BADGE,
  STATE_DOT,
} from "./strata-ui"
import { Badge } from "@/components/ui/badge"

const TARGET = 90
/** The Overview shows the top of the queue; the rest are one tap away. */
const NEEDS_YOU_ROWS = 3

interface BuildingRow {
  id: string
  name: string
  code: string
  pets: number
  compliance: number
  nonCompliant: number
}

export function PortfolioOverviewScreen({
  onOpenTab,
  onOpenBuilding,
}: {
  onOpenTab: (tab: "queue" | "buildings") => void
  onOpenBuilding: (id: string) => void
}) {
  const { buildings, selectedBuildingId, inScope, nameFor, queue: queueResult } = useStrata()
  const { data: pets, isLoading: petsLoading, error: petsError, refetch } = useBuildingPets()
  const { data: violations } = useViolations()
  const { data: fines } = useOutstandingFines()
  const queue = queueResult.items
  const { runAction, dialog } = useQueueActions(queueResult.refetchAll)

  const rows = useMemo<BuildingRow[]>(() => {
    const acc = new Map<string, { name: string; code: string; pets: number; sum: number; non: number }>()
    for (const b of buildings) acc.set(b.id, { name: b.name, code: b.code, pets: 0, sum: 0, non: 0 })
    for (const p of pets) {
      if (!p.buildingId) continue
      const e = acc.get(p.buildingId)
      if (!e) continue
      e.pets++
      e.sum += p.compliancePct
      if (p.compliancePct < 100) e.non++
    }
    return [...acc.entries()]
      .filter(([id]) => inScope(id))
      .map(([id, e]) => ({
        id,
        name: e.name,
        code: e.code,
        pets: e.pets,
        compliance: e.pets ? Math.round(e.sum / e.pets) : 100,
        nonCompliant: e.non,
      }))
      .sort((a, b) => a.compliance - b.compliance)
  }, [buildings, pets, inScope])

  const withPets = rows.filter((r) => r.pets > 0)
  const portfolioCompliance = withPets.length
    ? Math.round(withPets.reduce((s, r) => s + r.compliance, 0) / withPets.length)
    : 100

  const scopedQueue = queue.filter((q) => inScope(q.buildingId))
  const scopedPets = pets.filter((p) => inScope(p.buildingId))
  const openViolations = violations.filter((v) => inScope(v.buildingId)).length
  const scopedFines = fines.filter((f) => inScope(f.buildingId))
  const finesTotal = scopedFines.reduce((s, f) => s + f.amount, 0)

  // The top of the queue, each with its first action (Approve, Investigate,
  // Mark paid) — the same action, and the same confirm, as on the Queue. Rows
  // whose decision needs the full view (a document, an accommodation) open it.
  const needs: NeedsYouItem[] = scopedQueue.map((item) => {
    const first = actionsFor(item)[0]
    return {
      id: item.key,
      label: item.title,
      detail: `${nameFor(item.buildingId)} · ${item.ageLabel}`,
      state: item.urgency === "high" ? "at-risk" : "needs-review",
      action: first
        ? { label: first.label, onClick: () => void runAction(item, first) }
        : { label: "Review", onClick: () => onOpenTab("queue") },
      onOpen: () => onOpenTab("queue"),
    }
  })

  if (petsLoading) return <Spinner />
  if (petsError) return <LoadError message={petsError} onRetry={refetch} />

  return (
    <div className="space-y-9">
      {/* What waits on you comes first; the figures follow. */}
      {queueResult.error ? (
        <LoadError message={queueResult.error} onRetry={queueResult.refetchAll} />
      ) : (
        <NeedsYou
          items={needs}
          max={NEEDS_YOU_ROWS}
          loading={queueResult.isLoading}
          onSeeAll={() => onOpenTab("queue")}
          emptyText="Nothing is waiting on you in this scope."
        />
      )}
      {dialog}

      {/* KPI tiles */}
      <StatStrip>
        <StatTile
          label="Portfolio compliance"
          value={`${portfolioCompliance}%`}
          sub={selectedBuildingId === "all" ? `across ${withPets.length} building${withPets.length === 1 ? "" : "s"}` : "this building"}
          tone={portfolioCompliance < 75 ? "destructive" : portfolioCompliance < 90 ? "warning" : "success"}
        />
        <StatTile label="Open violations" value={openViolations} sub="unresolved" tone={openViolations ? "warning" : "default"} />
        <StatTile
          label="Fines outstanding"
          value={`$${finesTotal.toLocaleString(undefined, { minimumFractionDigits: 0 })}`}
          sub={`${scopedFines.length} unpaid`}
          tone={finesTone(finesTotal)}
        />
      </StatStrip>

      {/* One list, worst first: the bar is the figure, the tick is the target. */}
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <div>
            <h2 className="text-title text-foreground">Compliance by building — worst first</h2>
            <p className="text-meta text-muted-foreground">Portfolio detail. The line on each bar is the portfolio target, {TARGET}%.</p>
            {/* The two figures that left the tiles, said once in the header line. */}
            <p className="text-meta text-muted-foreground">
              Pets tracked: <span className="font-semibold tabular-nums text-foreground">{scopedPets.length}</span>{" "}
              registered + pending ·{" "}
              <button
                type="button"
                onClick={() => onOpenTab("queue")}
                className="-my-3 inline-flex min-h-11 items-center underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Needs your action:&nbsp;<span className="font-semibold tabular-nums text-foreground">{scopedQueue.length}</span>
                &nbsp;open work items
              </button>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenTab("buildings")}
            className="-my-2 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4"
          >
            Open buildings
          </button>
        </div>
        {rows.length === 0 ? (
          <p className="rounded-lg border border-border bg-card py-8 text-center text-meta text-muted-foreground">
            No buildings in scope.
          </p>
        ) : (
          <div className="rounded-lg border border-border bg-card px-5">
            <table className="w-full text-meta">
              <thead>
                <tr className="border-b border-border text-left text-caption text-muted-foreground">
                  <th className="py-3 pr-4 font-medium">Building</th>
                  <th className="hidden py-3 pr-6 font-medium md:table-cell">Compliance</th>
                  <th className="hidden py-3 pr-6 text-right font-medium sm:table-cell">Pets</th>
                  <th className="hidden py-3 pr-6 text-right font-medium sm:table-cell">Non-compliant</th>
                  <th className="py-3 font-medium max-md:text-right md:w-28">State</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const state = buildingState(r.compliance)
                  const bar = (
                    <span
                      className="relative block h-1.5 w-full rounded-full bg-muted"
                      title={`${r.name} — ${r.compliance}% compliant · ${r.nonCompliant} non-compliant`}
                    >
                      <span
                        className={`block h-1.5 rounded-full ${STATE_DOT[state]}`}
                        style={{ width: `${Math.max(r.compliance, 2)}%` }}
                      />
                      <span className="absolute -bottom-1 -top-1 w-0.5 bg-foreground" style={{ left: `${TARGET}%` }} />
                    </span>
                  )
                  return (
                    <tr
                      key={r.id}
                      onClick={() => onOpenBuilding(r.id)}
                      className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted"
                    >
                      <td className="py-4 pr-4 align-middle">
                        {/* The name is the row's button, so a keyboard reaches it too. */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onOpenBuilding(r.id)
                          }}
                          className="block text-left text-body font-semibold text-foreground underline-offset-4 outline-none hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {r.name}
                        </button>
                        <span className="block text-meta text-muted-foreground">{r.code}</span>
                        <span className="block text-meta text-muted-foreground sm:hidden">
                          {r.pets} pets, {r.nonCompliant} non-compliant
                        </span>
                        <span className="mt-3 block md:hidden">{bar}</span>
                      </td>
                      <td className="hidden w-2/5 py-4 pr-6 align-middle md:table-cell">
                        <span className="flex items-center gap-4">
                          {bar}
                          <span className="w-11 text-right font-semibold tabular-nums text-foreground">{r.compliance}%</span>
                        </span>
                      </td>
                      <td className="hidden py-4 pr-6 text-right tabular-nums text-foreground sm:table-cell">{r.pets}</td>
                      <td className="hidden py-4 pr-6 text-right tabular-nums text-foreground sm:table-cell">{r.nonCompliant}</td>
                      <td className="whitespace-nowrap py-4 align-middle max-md:text-right">
                        <span className="block font-headline text-title font-semibold tabular-nums text-foreground md:hidden">
                          {r.compliance}%
                        </span>
                        <Badge variant={STATE_BADGE[state]}>{STATE_LABEL[state]}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
