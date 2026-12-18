"use client"

import { toast } from "sonner"
import { useOwnerBookings, BOOKING_STATUS_LABEL } from "@/lib/data/bookings"
import { formatPrice } from "@/lib/data/business"
import { earningsSummary, feePercentLabel } from "@/lib/data/fees"
import { toCsv, downloadCsv } from "@/lib/csv"
import { SectionCard } from "@/components/ui/section-card"
import { Spinner } from "@/components/ui/spinner"
import { EmptyState } from "@/components/ui/empty"
import { DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export function EarningsTab({ businessId }: { businessId: string }) {
  const { data: bookings, isLoading } = useOwnerBookings(businessId)
  const e = earningsSummary(bookings)
  const ledger = bookings.filter((b) => ["completed", "paid"].includes(b.status))
  // A business prices in one currency; its bookings carry it. CAD is the
  // column default when there are no bookings yet.
  const currency = bookings[0]?.currency ?? "cad"
  const money = (cents: number) => formatPrice(cents, currency)

  function exportCsv() {
    const rows = ledger.map((b) => ({
      date: b.scheduledFor ? new Date(b.scheduledFor).toLocaleDateString() : new Date(b.createdAt).toLocaleDateString(),
      customer: b.customerName,
      service: b.serviceName ?? "—",
      pet: b.petName ?? "—",
      status: BOOKING_STATUS_LABEL[b.status],
      gross: (b.amountCents / 100).toFixed(2),
      fee: (b.commissionCents / 100).toFixed(2),
      net: ((b.amountCents - b.commissionCents) / 100).toFixed(2),
    }))
    downloadCsv(
      "earnings.csv",
      toCsv(rows, [
        { key: "date", label: "Date" },
        { key: "customer", label: "Customer" },
        { key: "service", label: "Service" },
        { key: "pet", label: "Pet" },
        { key: "status", label: "Status" },
        { key: "gross", label: `Price (${currency.toUpperCase()})` },
        { key: "fee", label: `Pet10x fee (${currency.toUpperCase()})` },
        { key: "net", label: `You keep (${currency.toUpperCase()})` },
      ]),
    )
    toast.success("Earnings exported")
  }

  if (isLoading) return <Spinner />

  return (
    <div className="space-y-9">
      {/* Gross, fee and net are one set (completed + paid), so Gross − Fee = Net.
          The customer pays the business directly, so the fee is owed, not withheld. */}
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-8">
          <Sum label="Gross earned" value={money(e.grossCents)} hint={`${e.countedBookings} completed booking${e.countedBookings === 1 ? "" : "s"}`} />
          <span aria-hidden="true" className="hidden pt-5 text-heading text-muted-foreground sm:block">−</span>
          <Sum label="Pet10x fee owed" value={money(e.feeCents)} hint="Pet10x invoices this separately." />
          <span aria-hidden="true" className="hidden pt-5 text-heading text-muted-foreground sm:block">=</span>
          <Sum label="Net to you" value={money(e.netCents)} hint={`after the ${feePercentLabel()} Pet10x fee`} />
        </div>
        <p className="mt-5 border-t border-border pt-4 text-meta text-foreground">
          <span className="font-semibold">Waiting for payment: {money(e.waitingCents)}</span>{" "}
          <span className="text-muted-foreground">{e.waitingCount} completed, not yet paid · included above</span>
        </p>
      </div>

      <SectionCard
        title="Per-booking ledger"
        actions={
          ledger.length > 0 ? (
            <Button variant="secondary" onClick={exportCsv}>
              Export CSV
            </Button>
          ) : null
        }
      >
        {ledger.length === 0 ? (
          <EmptyState icon={<DollarSign className="h-8 w-8" />} title="No earnings yet" detail="Completed bookings show up here with the price, the Pet10x fee and what you keep." />
        ) : (
          <>
          <ul className="divide-y divide-border sm:hidden">
            {ledger.map((b) => (
              <li key={b.id} className="flex items-start justify-between gap-4 py-4 first:pt-1 last:pb-1">
                <div className="min-w-0">
                  <p className="text-body font-semibold text-foreground">{b.serviceName ?? "—"}</p>
                  <p className="text-meta text-muted-foreground">
                    {b.customerName}, {new Date(b.scheduledFor ?? b.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-meta text-muted-foreground">
                    {formatPrice(b.amountCents, b.currency)} −{formatPrice(b.commissionCents, b.currency)} Pet10x fee
                  </p>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end">
                  <p className="text-body font-semibold tabular-nums text-foreground">
                    {formatPrice(b.amountCents - b.commissionCents, b.currency)}
                  </p>
                  <Badge variant={b.status === "paid" ? "success" : "warning"}>{BOOKING_STATUS_LABEL[b.status]}</Badge>
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-meta">
              <thead>
                <tr className="border-b border-border text-left text-caption text-muted-foreground">
                  <th className="py-3 pr-3 font-medium">Date</th>
                  <th className="py-3 pr-3 font-medium">Service</th>
                  <th className="py-3 pr-3 font-medium">Customer</th>
                  <th className="py-3 pr-3 text-right font-medium">Price</th>
                  <th className="py-3 pr-3 text-right font-medium">Pet10x fee</th>
                  <th className="py-3 pr-3 text-right font-medium">You keep</th>
                  <th className="py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((b) => (
                  <tr key={b.id} className="border-b border-border last:border-0">
                    <td className="py-3.5 pr-3 text-muted-foreground">
                      {new Date(b.scheduledFor ?? b.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 pr-3 font-medium text-foreground">{b.serviceName ?? "—"}</td>
                    <td className="py-3.5 pr-3 text-muted-foreground">{b.customerName}</td>
                    <td className="py-3.5 pr-3 text-right tabular-nums">{formatPrice(b.amountCents, b.currency)}</td>
                    <td className="py-3.5 pr-3 text-right tabular-nums text-foreground">−{formatPrice(b.commissionCents, b.currency)}</td>
                    <td className="py-3.5 pr-3 text-right font-semibold tabular-nums text-foreground">
                      {formatPrice(b.amountCents - b.commissionCents, b.currency)}
                    </td>
                    <td className="py-3.5 text-right">
                      <Badge variant={b.status === "paid" ? "success" : "warning"}>
                        {BOOKING_STATUS_LABEL[b.status]}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </SectionCard>
    </div>
  )
}

function Sum({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div>
      <p className="text-caption text-muted-foreground">{label}</p>
      <p className="font-headline text-heading font-semibold tabular-nums text-foreground">{value}</p>
      <p className="text-meta text-muted-foreground">{hint}</p>
    </div>
  )
}
