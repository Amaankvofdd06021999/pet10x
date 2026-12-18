"use client"

import { LoadError } from "@/components/ui/load-error"
import { useMemo } from "react"
import { Info, Loader2, Landmark } from "lucide-react"
import { useManagerMunicipalReports, municipalTypeLabel } from "@/lib/data/municipal"
import { summariseMunicipalReports } from "@/lib/data/municipal-summary"
import { Badge } from "@/components/ui/badge"

const TYPE_BADGE: Record<string, "neutral" | "warning" | "danger" | "info"> = {
  attack_on_person: "danger",
  attack_on_pet: "danger",
  dangerous_animal: "warning",
  animal_at_large: "info",
}

/**
 * City reports about the area a building is in, as counts. Read-only.
 *
 * A SUMMARY, NOT A LIST, deliberately. 20260810000006 kept these reports from
 * managers because, in a small building, what was written and where it
 * happened identify whoever wrote it. So a manager sees how many of each kind
 * were reported in their city, month by month, and nothing else — the
 * function behind this returns nothing else (20261008000005).
 *
 * Shared by the manager's Incidents screen and the strata building detail so
 * the two cannot disagree, above all about the disclosure: these went to
 * Pet10x, not to the city. Pet10x files nothing with any municipality.
 */
export function MunicipalReportsList({ buildingId }: { buildingId: string | null | undefined }) {
  const { data: reports, isLoading, error, refetch } = useManagerMunicipalReports(buildingId)
  const summary = useMemo(() => summariseMunicipalReports(reports), [reports])
  const city = reports[0]?.municipality

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
        <Info className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" aria-hidden="true" />
        <p className="text-meta text-muted-foreground">
          <span className="font-semibold text-foreground">Pet10x does not file with the city.</span>{" "}These are counts of
          reports people made through Pet10x about animals in your building&apos;s city. They were not sent to animal
          control. To protect the people who made them, what was written, where and by whom is not shown.
        </p>
      </div>

      {!buildingId ? null : isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading city reports" />
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={refetch} />
      ) : summary.total === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <Landmark className="mx-auto h-7 w-7 text-foreground" aria-hidden="true" />
          <h3 className="mt-3 text-title text-foreground">No city reports</h3>
          <p className="mx-auto mt-1 max-w-[24rem] text-meta text-muted-foreground">
            Nobody has reported an animal in this building&apos;s city through Pet10x — or a Pet10x admin has not set
            which city the building is in yet.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="font-headline text-title font-semibold text-foreground">
              {summary.total} report{summary.total === 1 ? "" : "s"}
              {city ? ` in ${city}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {summary.byType.map((t) => (
                <Badge key={t.type} variant={TYPE_BADGE[t.type] ?? "neutral"}>
                  {municipalTypeLabel(t.type)} · {t.count}
                </Badge>
              ))}
            </div>
          </div>
          <ul className="divide-y divide-border rounded-lg border border-border bg-card px-5">
            {summary.byMonth.map((m) => (
              <li key={m.month} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3.5">
                <span className="w-32 text-meta font-semibold text-foreground">{m.label}</span>
                <span className="flex flex-1 flex-wrap gap-x-3 gap-y-0.5 text-meta text-muted-foreground">
                  {Object.entries(m.counts).map(([type, n]) => (
                    <span key={type}>
                      {municipalTypeLabel(type)} <span className="tabular-nums text-foreground">{n}</span>
                    </span>
                  ))}
                </span>
                <span className="text-meta tabular-nums text-muted-foreground">{m.total}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
