"use client"

import { useMemo } from "react"
import { toast } from "sonner"
import { useBuildingPets, useViolations, useResolvedViolations } from "@/lib/data"
import { useOutstandingFines } from "@/lib/data/portfolio"
import { toCsv, downloadCsv } from "@/lib/csv"
import { complianceCensusCsv } from "@/lib/data/compliance-report"
import { finesTone } from "@/lib/data/strata-scope"
import { useStrata } from "./portal-context"
import { SectionCard, Spinner, StatStrip, StatTile } from "./strata-ui"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Metric {
  id: string
  name: string
  code: string
  compliance: number
  pets: number
  nonCompliant: number
  openViolations: number
  resolvedViolations: number
  finesOutstanding: number
}

export function ReportsScreen() {
  const { buildings, inScope } = useStrata()
  const { data: pets, isLoading } = useBuildingPets()
  const { data: openV } = useViolations()
  const { data: resolvedV } = useResolvedViolations()
  const { data: fines } = useOutstandingFines()

  const metrics = useMemo<Metric[]>(() => {
    return buildings.map((b) => {
      const bp = pets.filter((p) => p.buildingId === b.id)
      const compliance = bp.length ? Math.round(bp.reduce((s, p) => s + p.compliancePct, 0) / bp.length) : 100
      return {
        id: b.id,
        name: b.name,
        code: b.code,
        compliance,
        pets: bp.length,
        nonCompliant: bp.filter((p) => p.compliancePct < 100).length,
        openViolations: openV.filter((v) => v.buildingId === b.id).length,
        resolvedViolations: resolvedV.filter((v) => v.buildingId === b.id).length,
        finesOutstanding: fines.filter((f) => f.buildingId === b.id).reduce((s, f) => s + f.amount, 0),
      }
    })
  }, [buildings, pets, openV, resolvedV, fines])

  // The building picker narrows the rows; the median stays the whole
  // portfolio's, since it is the benchmark each building is measured against.
  const shown = useMemo(() => metrics.filter((m) => inScope(m.id)), [metrics, inScope])
  const finesTotal = shown.reduce((s, m) => s + m.finesOutstanding, 0)

  const median = useMemo(() => {
    const withPets = metrics.filter((m) => m.pets > 0).map((m) => m.compliance).sort((a, b) => a - b)
    if (!withPets.length) return 100
    const mid = Math.floor(withPets.length / 2)
    return withPets.length % 2 ? withPets[mid] : Math.round((withPets[mid - 1] + withPets[mid]) / 2)
  }, [metrics])

  function exportPortfolio() {
    const rows = shown.map((m) => ({
      building: m.name,
      code: m.code,
      compliance_pct: m.compliance,
      benchmark_vs_median: m.compliance - median,
      pets: m.pets,
      non_compliant: m.nonCompliant,
      open_violations: m.openViolations,
      resolved_violations: m.resolvedViolations,
      fines_outstanding: m.finesOutstanding.toFixed(2),
    }))
    downloadCsv(
      "portfolio-summary.csv",
      toCsv(rows, [
        { key: "building", label: "Building" },
        { key: "code", label: "Code" },
        { key: "compliance_pct", label: "Compliance %" },
        { key: "benchmark_vs_median", label: "vs Median (pts)" },
        { key: "pets", label: "Pets" },
        { key: "non_compliant", label: "Non-compliant" },
        { key: "open_violations", label: "Open violations" },
        { key: "resolved_violations", label: "Resolved violations" },
        { key: "fines_outstanding", label: "Fines outstanding ($)" },
      ]),
    )
    toast.success("Portfolio summary exported")
  }

  function exportBoardPack(m: Metric) {
    // The same census the building Compliance Report exports (lib/data/compliance-report.ts).
    const csv = complianceCensusCsv(pets.filter((p) => p.buildingId === m.id))
    const header = `Board pack — ${m.name} (${m.code})\nCompliance,${m.compliance}% (portfolio median ${median}%)\nPets,${m.pets}\nOpen violations,${m.openViolations}\nFines outstanding,$${m.finesOutstanding.toFixed(2)}\n\n`
    downloadCsv(`board-pack-${m.code}.csv`, header + csv)
    toast.success(`Board pack for ${m.name} exported`)
  }

  if (isLoading) return <Spinner />

  return (
    <div className="space-y-9">
      <StatStrip>
        <StatTile label="Portfolio median" value={`${median}%`} sub="benchmark line" tone="info" />
        <StatTile label="Buildings" value={shown.length} />
        <StatTile label="Total fines outstanding" value={`$${finesTotal.toFixed(0)}`} tone={finesTone(finesTotal)} />
      </StatStrip>

      <SectionCard
        title="Portfolio summary"
        action={
          <Button variant="secondary" onClick={exportPortfolio}>
            Export CSV
          </Button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-meta">
            <thead>
              <tr className="border-b border-border text-left text-caption text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Building</th>
                <th className="py-3 pr-3 text-right font-medium">Compliance</th>
                <th className="py-3 pr-3 text-right font-medium">vs median</th>
                <th className="py-3 pr-3 text-right font-medium">Open viol.</th>
                <th className="py-3 text-right font-medium">Fines</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => {
                const delta = m.compliance - median
                return (
                  <tr key={m.id} className="border-b border-border last:border-0">
                    <td className="py-3.5 pr-3 font-medium text-foreground">{m.name}</td>
                    <td className="py-3.5 pr-3 text-right font-semibold tabular-nums">{m.compliance}%</td>
                    {/* Dark figures; the arrow's colour carries above or below. */}
                    <td className="py-3.5 pr-3 text-right tabular-nums text-foreground">
                      <span className="inline-flex items-center gap-0.5">
                        {delta < 0 ? (
                          <ArrowDownRight className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                        )}
                        {delta > 0 ? "+" : ""}
                        {delta}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3 text-right tabular-nums text-muted-foreground">{m.openViolations}</td>
                    <td className="py-3.5 text-right tabular-nums text-muted-foreground">
                      ${m.finesOutstanding.toFixed(0)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard title="Board packs (per building)">
        <div className="divide-y divide-border">
          {shown.map((m) => (
            <div key={m.id} className="flex items-center gap-3 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-semibold text-foreground">{m.name}</p>
                <p className="text-meta text-muted-foreground">
                  {m.compliance}% compliant · {m.pets} pets · {m.openViolations} open · ${m.finesOutstanding.toFixed(0)}{" "}
                  owed
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => exportBoardPack(m)}>
                CSV
              </Button>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}
