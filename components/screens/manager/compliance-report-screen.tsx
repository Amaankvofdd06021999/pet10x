"use client"

import { Download, Loader2, Printer } from "lucide-react"
import { toast } from "sonner"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { downloadCsv } from "@/lib/csv"
import type { BuildingRules } from "@/lib/data/compliance"
import { complianceCensusCsv, nextExpiry, STAGE_LABEL } from "@/lib/data/compliance-report"
import { useComplianceReport } from "@/lib/data/compliance-report-live"
import { useBuildingPets, useBuildingResidents } from "@/lib/data"
import { linkForPet } from "@/lib/data/pet-owner-link"
import { RequestInfoButton } from "@/components/screens/manager/request-info-button"
import { Button } from "@/components/ui/button"
import { LoadError } from "@/components/ui/load-error"

/**
 * Settings › Compliance Report. One building's pets against its rules: who is
 * registered, who is compliant and what is missing, what has expired or
 * expires within 30 days, and the open cases by stage. Download CSV gives the
 * per-pet census; Print prints only this report (`.print-root` in
 * app/globals.css), so the browser's "Save as PDF" is the PDF.
 */
export function ComplianceReportScreen({
  buildingId,
  buildingName,
  rules,
  onBack,
}: {
  buildingId: string
  buildingName: string
  rules: BuildingRules
  onBack: () => void
}) {
  const { data: report, isLoading, error, refetch } = useComplianceReport(buildingId, rules)
  /* Each pet's owner link, so a row can ask for what that pet is missing. The
     request is keyed on the link (/api/manager/request-info); `linkForPet`
     finds it from the lists the Residents screen reads. */
  const { data: ownerPets } = useBuildingPets()
  const { data: links } = useBuildingResidents()
  const generated = new Date().toLocaleDateString("en-CA", { month: "long", day: "numeric", year: "numeric" })

  function exportCsv() {
    if (!report) return
    const csv = complianceCensusCsv(
      report.rows.map((r) => ({ ...r, nextExpiry: nextExpiry(r) })),
      { detailed: true },
    )
    const slug = buildingName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "building"
    downloadCsv(`compliance-${slug}-${new Date().toLocaleDateString("en-CA")}.csv`, csv)
    toast.success("Compliance report downloaded")
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="no-print">
        <IOSNavBar title="Compliance Report" largeTitle={false} leftAction={<NavBackButton onClick={onBack} />} />
      </div>
      <main className="ios-scroll flex-1 px-4 pb-24">
        {isLoading && !report ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : error || !report ? (
          <LoadError message={error ?? "Couldn't load the compliance report."} onRetry={() => void refetch()} />
        ) : (
          <>
            <div className="no-print mb-7 flex flex-wrap gap-3">
              <Button onClick={exportCsv} disabled={report.rows.length === 0}>
                <Download className="h-4 w-4" /> Download CSV
              </Button>
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print
              </Button>
            </div>

            <article className="print-root space-y-9">
              <header>
                <h2 className="text-heading text-foreground">{buildingName} — pet compliance</h2>
                <p className="text-caption text-muted-foreground">Generated {generated}</p>
              </header>

              <section className="print-card grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-4">
                <Figure label="Pets registered" value={report.registered} />
                <Figure label="Awaiting registration" value={report.pending} />
                <Figure label="Fully compliant" value={report.compliant} />
                <Figure label="Missing something" value={report.nonCompliant} tone={report.nonCompliant > 0 ? "warn" : undefined} />
              </section>

              <Card title="Missing requirements">
                {report.missingByItem.length === 0 ? (
                  <Empty text={report.pets === 0 ? "No pets in this building yet." : "Every pet meets every rule."} />
                ) : (
                  <Table
                    head={["Requirement", "Pets missing it"]}
                    rows={report.missingByItem.map((m) => [m.item, String(m.pets)])}
                  />
                )}
              </Card>

              <Card title="Expired or expiring within 30 days">
                {report.expiring.length === 0 ? (
                  <Empty text="Nothing has expired or expires in the next 30 days." />
                ) : (
                  <Table
                    head={["Pet", "Unit", "Record", "Expires"]}
                    rows={report.expiring.map((e) => [
                      e.pet,
                      e.unit ?? "—",
                      e.item,
                      `${e.expiresOn}${e.expired ? " (expired)" : ""}`,
                    ])}
                  />
                )}
              </Card>

              <Card title="Open violations by stage">
                <Table
                  head={["Stage", "Open cases"]}
                  rows={report.openByStage.map((s) => [STAGE_LABEL[s.stage] ?? s.stage, String(s.count)])}
                />
              </Card>

              <Card title={`Pets (${report.pets})`}>
                {report.rows.length === 0 ? (
                  <Empty text="No pets in this building yet." />
                ) : (
                  <Table
                    head={["Pet", "Unit", "Compliance", "Missing", ""]}
                    rows={report.rows.map((r) => {
                      const link = r.missing.length > 0 ? linkForPet(r.id, ownerPets, links) : null
                      return [
                        r.name,
                        r.unit ?? "—",
                        `${r.compliancePct}%`,
                        r.missing.join(", ") || "—",
                        link ? (
                          <span className="no-print">
                            <RequestInfoButton
                              resident={link}
                              missing={r.missing.map((m) => `${m} (${r.name})`)}
                              label="Request info"
                            />
                          </span>
                        ) : (
                          ""
                        ),
                      ]
                    })}
                  />
                )}
              </Card>
            </article>
          </>
        )}
      </main>
    </div>
  )
}

function Figure({ label, value, tone }: { label: string; value: number; tone?: "warn" }) {
  return (
    <div className="-mb-px -mr-px border-b border-r border-border px-5 py-4">
      <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
        {tone === "warn" && <span aria-hidden="true" className="size-2 rounded-full bg-warning" />}
        {label}
      </p>
      <p className="font-headline text-heading font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-title text-foreground">{title}</h3>
      <div className="print-card rounded-lg border border-border bg-card px-5 py-2">{children}</div>
    </section>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="py-3 text-meta text-muted-foreground">{text}</p>
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-meta">
        <thead>
          <tr className="border-b border-border text-left text-caption text-muted-foreground">
            {head.map((h) => (
              <th key={h} className="py-3 pr-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border last:border-0">
              {r.map((c, j) => (
                <td key={j} className="py-3 pr-3 text-foreground">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
