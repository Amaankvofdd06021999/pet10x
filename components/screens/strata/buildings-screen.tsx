"use client"

import { useMemo } from "react"
import { useBuildingPets } from "@/lib/data"
import { useStrata } from "./portal-context"
import { BuildingDetail } from "./building-detail"
import { Spinner, LoadError, buildingState, STATE_LABEL, STATE_BADGE } from "./strata-ui"
import { Badge } from "@/components/ui/badge"
import { ChevronRight } from "lucide-react"

/**
 * The portfolio's buildings, worst compliance first; one opens its detail. The
 * open building is held by the page, so an Overview row can open one too. The
 * header's building picker narrows the list like every other tab.
 */
export function BuildingsScreen({ openId, onOpen }: { openId: string | null; onOpen: (id: string | null) => void }) {
  const { buildings, isLoading: bLoading, error: bError, refetch, inScope, queue: queueResult } = useStrata()
  const { data: pets, isLoading: pLoading, error: pError, refetch: refetchPets } = useBuildingPets()
  const queue = queueResult.items
  const setOpenId = onOpen

  const cards = useMemo(() => {
    const comp = new Map<string, { pets: number; sum: number }>()
    for (const p of pets) {
      if (!p.buildingId) continue
      const e = comp.get(p.buildingId) ?? { pets: 0, sum: 0 }
      e.pets++
      e.sum += p.compliancePct
      comp.set(p.buildingId, e)
    }
    const queueByBuilding = new Map<string, number>()
    for (const q of queue) {
      if (!q.buildingId) continue
      queueByBuilding.set(q.buildingId, (queueByBuilding.get(q.buildingId) ?? 0) + 1)
    }
    return buildings
      .filter((b) => inScope(b.id))
      .map((b) => {
        const c = comp.get(b.id)
        return {
          ...b,
          pets: c?.pets ?? 0,
          compliance: c && c.pets ? Math.round(c.sum / c.pets) : 100,
          queueCount: queueByBuilding.get(b.id) ?? 0,
        }
      })
      .sort((a, b) => a.compliance - b.compliance)
  }, [buildings, pets, queue, inScope])

  if (openId) return <BuildingDetail buildingId={openId} onBack={() => setOpenId(null)} />

  if (bLoading || pLoading) return <Spinner />
  if (bError) return <LoadError message={bError} onRetry={refetch} />
  if (pError) return <LoadError message={pError} onRetry={refetchPets} />

  return (
    <div className="divide-y divide-border rounded-lg border border-border bg-card px-5">
      {cards.map((b) => {
        const state = buildingState(b.compliance)
        return (
          <button
            key={b.id}
            onClick={() => setOpenId(b.id)}
            className="flex w-full items-center gap-4 py-4 text-left outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-semibold text-foreground">{b.name}</span>
              <span className="block truncate text-meta text-muted-foreground">
                {b.code}
                {b.city ? ` · ${b.city}` : ""}
              </span>
              <span className="block text-meta text-muted-foreground sm:hidden">
                {b.pets} pets{b.queueCount > 0 ? `, ${b.queueCount} waiting` : ""}
              </span>
            </span>
            <span className="hidden w-24 text-meta text-foreground sm:block">{b.pets} pets</span>
            <span className="hidden w-28 text-meta text-foreground sm:block">
              {b.queueCount > 0 ? `${b.queueCount} waiting` : ""}
            </span>
            <span className="flex flex-col items-end sm:w-24 sm:items-start">
              <span className="font-headline text-title font-semibold tabular-nums text-foreground">{b.compliance}%</span>
              <Badge variant={STATE_BADGE[state]}>{STATE_LABEL[state]}</Badge>
            </span>
            <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
