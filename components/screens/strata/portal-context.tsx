"use client"

import { createContext, useContext, useMemo, useState, type ReactNode } from "react"
import { usePortfolioBuildings, type PortfolioBuilding } from "@/lib/data/portfolio"
import { useWorkQueue, type UseWorkQueueResult } from "@/lib/data/work-queue"
import { inScope as inScopeOf } from "@/lib/data/strata-scope"
import { Building2, Check, ChevronDown } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface StrataCtx {
  buildings: PortfolioBuilding[]
  isLoading: boolean
  error: string | null
  refetch: () => void
  /** "all" = whole portfolio, otherwise a single building id. */
  selectedBuildingId: string | "all"
  setSelectedBuildingId: (v: string | "all") => void
  selectedBuilding: PortfolioBuilding | null
  /** Resolve a building_id to its display name (for building-tagging rows). */
  nameFor: (id: string | null | undefined) => string
  /** True when a row's building matches the current scope. */
  inScope: (id: string | null | undefined) => boolean
  /**
   * The work queue, read once for the whole portal so the Queue tab's badge,
   * the Overview's "Needs you" and the Queue itself always agree — an action
   * taken in one refreshes all three.
   */
  queue: UseWorkQueueResult
}

const Ctx = createContext<StrataCtx | null>(null)

export function StrataProvider({ children }: { children: ReactNode }) {
  const { data: buildings, isLoading, error, refetch } = usePortfolioBuildings()
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | "all">("all")
  const { items: queueItems, isLoading: queueLoading, error: queueError, refetchAll } = useWorkQueue()

  const value = useMemo<StrataCtx>(() => {
    const byId = new Map(buildings.map((b) => [b.id, b]))
    return {
      buildings,
      isLoading,
      error,
      refetch,
      selectedBuildingId,
      setSelectedBuildingId,
      selectedBuilding: selectedBuildingId === "all" ? null : byId.get(selectedBuildingId) ?? null,
      nameFor: (id) => (id ? byId.get(id)?.name ?? "—" : "—"),
      inScope: (id) => inScopeOf(selectedBuildingId, id),
      queue: { items: queueItems, isLoading: queueLoading, error: queueError, refetchAll },
    }
  }, [buildings, isLoading, error, refetch, selectedBuildingId, queueItems, queueLoading, queueError, refetchAll])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStrata(): StrataCtx {
  const v = useContext(Ctx)
  if (!v) throw new Error("useStrata must be used within a StrataProvider")
  return v
}

/** Portfolio ⇄ single-building selector, shown in the portal header. */
export function BuildingSwitcher() {
  const { buildings, selectedBuildingId, setSelectedBuildingId } = useStrata()
  const [open, setOpen] = useState(false)
  const current =
    selectedBuildingId === "all"
      ? `All buildings (${buildings.length})`
      : buildings.find((b) => b.id === selectedBuildingId)?.name ?? "Building"

  // A Radix popover rather than a click-catcher backdrop: Escape closes it,
  // focus moves into the list and returns to the button afterwards.
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          aria-label={`Building: ${current}`}
          className="flex items-center gap-2 min-h-11 rounded-full border border-input bg-card px-4 text-meta font-semibold text-foreground transition-colors hover:border-foreground"
        >
          <Building2 className="h-5 w-5 text-foreground" aria-hidden="true" />
          <span className="max-w-[180px] truncate">{current}</span>
          <ChevronDown
            className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-80 w-64 overflow-y-auto rounded-lg border border-border bg-popover p-2 shadow-float"
      >
        <SwitcherItem
          label={`All buildings (${buildings.length})`}
          active={selectedBuildingId === "all"}
          onClick={() => {
            setSelectedBuildingId("all")
            setOpen(false)
          }}
        />
        <div className="my-1 h-px bg-border" />
        {buildings.map((b) => (
          <SwitcherItem
            key={b.id}
            label={b.name}
            sub={b.code}
            active={selectedBuildingId === b.id}
            onClick={() => {
              setSelectedBuildingId(b.id)
              setOpen(false)
            }}
          />
        ))}
      </PopoverContent>
    </Popover>
  )
}

function SwitcherItem({
  label,
  sub,
  active,
  onClick,
}: {
  label: string
  sub?: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-meta transition-colors ${
        active ? "bg-muted text-foreground" : "text-foreground hover:bg-muted"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        {sub ? <span className="block truncate text-caption text-muted-foreground">{sub}</span> : null}
      </span>
      {active ? <Check className="h-4 w-4 flex-shrink-0 text-foreground" /> : null}
    </button>
  )
}
