"use client"

import { useState } from "react"
import { Loader2, ScrollText } from "lucide-react"
import { ChoiceChip } from "@/components/ui/choice-chip"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { AUDIT_AREAS, type AuditArea } from "@/lib/data/audit-log"
import { AUDIT_PAGE, useBuildingAuditLog } from "@/lib/data/audit-log-live"
import { Button } from "@/components/ui/button"
import { LoadError } from "@/components/ui/load-error"

/**
 * Settings › Audit Log. Every recorded change to the building, newest first,
 * fifty at a time, as sentences — "Dana Whitlock moved a bylaw case from open
 * to warning". The raw metadata and the ip hash are never shown.
 */
export function AuditLogScreen({
  buildingId,
  buildingName,
  onBack,
}: {
  buildingId: string
  buildingName: string
  onBack: () => void
}) {
  const [area, setArea] = useState<AuditArea | null>(null)
  const [page, setPage] = useState(0)
  const { data: entries, total, isLoading, error, refetch } = useBuildingAuditLog(buildingId, area, page)
  const pages = Math.max(1, Math.ceil(total / AUDIT_PAGE))

  const pick = (a: AuditArea | null) => {
    setArea(a)
    setPage(0)
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar title="Audit Log" largeTitle={false} leftAction={<NavBackButton onClick={onBack} />} />
      <main className="ios-scroll flex-1 px-4 pb-24">
        <p className="mb-3 text-meta text-muted-foreground">
          Every recorded change to {buildingName}: cases, fines, rules, accommodations, incidents, community and
          emergency access. Anonymous reports stay anonymous here.
        </p>

        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Filter by area">
          {[{ id: null, label: "All" } as { id: AuditArea | null; label: string }, ...AUDIT_AREAS].map((a) => (
            <ChoiceChip key={a.label} selected={area === a.id} onClick={() => pick(a.id)}>
              {a.label}
            </ChoiceChip>
          ))}
        </div>

        {isLoading && entries.length === 0 ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <LoadError message={error} onRetry={() => void refetch()} />
        ) : entries.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <ScrollText className="mx-auto h-6 w-6 text-muted-foreground" />
            <p className="mt-2 text-meta text-muted-foreground">
              {area ? "Nothing recorded in this area yet." : "Nothing recorded for this building yet."}
            </p>
          </div>
        ) : (
          <>
            <ol className="divide-y divide-border rounded-lg border border-border bg-card px-5">
              {entries.map((e) => (
                <li key={e.id} className="py-3.5 md:flex md:items-baseline md:justify-between md:gap-6">
                  <p className="text-body text-foreground">
                    <span className="font-semibold">{e.actor}</span> {e.sentence}
                  </p>
                  <time dateTime={e.at} className="flex-shrink-0 text-meta text-muted-foreground">
                    {new Date(e.at).toLocaleString("en-CA", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                </li>
              ))}
            </ol>
            {pages > 1 && (
              <div className="mt-3 flex items-center justify-between">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0 || isLoading}
                >
                  Newer
                </Button>
                <span className="text-caption text-muted-foreground">
                  Page {page + 1} of {pages}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                  disabled={page >= pages - 1 || isLoading}
                >
                  Older
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
