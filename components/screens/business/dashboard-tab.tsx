"use client"

import { Button } from "@/components/ui/button"
import { useMemo, useState } from "react"
import { profileCompleteness, formatPrice, type MyBusiness } from "@/lib/data/business"
import { useBusinessServices, useBusinessReviews, type OwnerBooking } from "@/lib/data/bookings"
import { dashboardTasks, type DashboardTask } from "@/lib/data/business-bookings"
import { visibleNeedsYou } from "@/lib/needs-you"
import { earningsSummary } from "@/lib/data/fees"
import { StatStrip, StatTile } from "@/components/ui/stat-tile"
import { SectionCard } from "@/components/ui/section-card"
import { Spinner } from "@/components/ui/spinner"
import { Stars } from "./business-ui"
import { BadgeCheck, AlertTriangle, Inbox, DollarSign, MessageSquare, ChevronRight } from "lucide-react"

export function DashboardTab({
  business,
  bookingsQuery,
  onOpenTab,
  onOpenBooking,
}: {
  business: MyBusiness
  /** Read once by the console, so this, the Bookings tab and its badge agree. */
  bookingsQuery: { data: OwnerBooking[]; isLoading: boolean }
  onOpenTab: (t: "bookings" | "storefront" | "earnings" | "reviews") => void
  /** Opens the Bookings tab at this exact booking. */
  onOpenBooking: (id: string) => void
}) {
  const { data: bookings, isLoading } = bookingsQuery
  const { data: services } = useBusinessServices(business.id)
  const { data: reviews } = useBusinessReviews(business.id)

  // Archived services are hidden from customers, so they don't count toward a bookable profile.
  const completeness = profileCompleteness(business, services.filter((s) => s.active).length)
  const earnings = earningsSummary(bookings)

  const requests = bookings.filter((b) => b.status === "requested")
  const todayJobs = useMemo(() => {
    const today = new Date().toDateString()
    return bookings.filter(
      (b) => b.scheduledFor && new Date(b.scheduledFor).toDateString() === today && ["confirmed", "in_progress"].includes(b.status),
    )
  }, [bookings])
  const booked30d = bookings
    .filter((b) => new Date(b.createdAt).getTime() > Date.now() - 30 * 86_400_000 && b.status !== "declined" && b.status !== "cancelled")
    .reduce((s, b) => s + b.amount, 0)
  // A business prices in one currency; CAD is the column default.
  const currency = bookings[0]?.currency ?? "cad"
  // Five rows at most, oldest-overdue request first; the rest behind "View all".
  const tasks = dashboardTasks(bookings, reviews)
  const [showAll, setShowAll] = useState(false)
  const { shown, hidden } = visibleNeedsYou(
    tasks.map((t) => ({ id: t.id, label: t.title, priority: t.priority })),
    showAll ? tasks.length : undefined,
  )
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const openTask = (t: DashboardTask) => (t.bookingId ? onOpenBooking(t.bookingId) : onOpenTab("reviews"))

  if (isLoading) return <Spinner />

  return (
    <div className="space-y-9">
      {/* Q1: Am I visible? Until Pet10x verifies the business this is the
          message that matters most, so it comes first. */}
      {!business.isVerified && (
        <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold text-foreground">Not yet visible to customers</p>
            <p className="text-meta text-muted-foreground">
              Your listing is hidden until Pet10x verifies your business.
            </p>
            <div className="mt-2 max-w-xs">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-foreground" style={{ width: `${completeness.pct}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-caption text-muted-foreground">
                <span>Profile {completeness.pct}% complete</span>
                <span>
                  {completeness.done} / {completeness.total}
                </span>
              </div>
            </div>
            {completeness.missing.length > 0 && (
              <Button variant="link" size="sm" className="mt-2" onClick={() => onOpenTab("storefront")}>
                Next: {completeness.missing.filter((m) => m !== "Pet10x verification")[0] ?? "awaiting Pet10x review"}
              </Button>
            )}
          </div>
        </div>
      )}
    <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-10">
      <div className="min-w-0 space-y-9">
      {/* Needs you now */}
      <SectionCard title="Needs you now">
        {tasks.length === 0 ? (
          <p className="py-3 text-meta text-muted-foreground">You&apos;re all caught up.</p>
        ) : (
          <div className="divide-y divide-border">
            {shown.map(({ id }) => {
              const t = byId.get(id)!
              return (
                <Row
                  key={t.id}
                  tone={t.tone}
                  icon={
                    t.kind === "request" ? (
                      <Inbox className="h-5 w-5" />
                    ) : t.kind === "payment" ? (
                      <DollarSign className="h-5 w-5" />
                    ) : (
                      <MessageSquare className="h-5 w-5" />
                    )
                  }
                  title={t.title}
                  sub={t.sub}
                  meta={t.meta}
                  onClick={() => openTask(t)}
                />
              )
            })}
            {hidden > 0 && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="flex min-h-11 w-full items-center justify-between py-3 text-left text-meta font-semibold text-foreground outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
              >
                View all {tasks.length}
                <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </SectionCard>

      {/* Q2 + Q4 */}
      <StatStrip>
        <StatTile
          label="New requests"
          value={requests.length}
          hint="awaiting your reply"
          tone={requests.length ? "warn" : "default"}
          onClick={() => onOpenTab("bookings")}
        />
        <StatTile
          label="Jobs today"
          value={todayJobs.length}
          hint={
            todayJobs.length
              ? `next at ${new Date(todayJobs[0].scheduledFor!).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`
              : "nothing scheduled"
          }
        />
        <StatTile
          label="Booked (30d)"
          value={formatPrice(Math.round(booked30d * 100), currency)}
          hint={`${formatPrice(earnings.netCents, currency)} earned after Pet10x fee`}
          tone="accent"
          onClick={() => onOpenTab("earnings")}
        />
        <StatTile
          label="Rating"
          value={business.ratingCount ? business.ratingAvg.toFixed(1) : "—"}
          hint={business.ratingCount ? `from ${business.ratingCount} review${business.ratingCount === 1 ? "" : "s"}` : "no reviews yet"}
          tone="good"
          onClick={() => onOpenTab("reviews")}
        />
      </StatStrip>

      </div>
      <div className="space-y-9">
      <SectionCard title="Upcoming schedule">
        {todayJobs.length === 0 ? (
          <p className="py-3 text-meta text-muted-foreground">Nothing scheduled today.</p>
        ) : (
          <div className="divide-y divide-border">
            {todayJobs.map((b) => (
              <div key={b.id} className="flex items-center gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body text-foreground">
                    {b.serviceName} — {b.petName}
                  </p>
                  <p className="text-meta text-muted-foreground">{b.customerName}</p>
                </div>
                <span className="text-body font-semibold tabular-nums text-foreground">
                  {new Date(b.scheduledFor!).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {business.ratingCount > 0 && (
        <SectionCard title="Latest review">
          <div className="flex items-start gap-3">
            <Stars rating={reviews[0]?.rating ?? 0} />
            <div className="min-w-0 flex-1">
              <p className="text-body text-foreground">{reviews[0]?.comment}</p>
              <p className="mt-0.5 text-meta text-muted-foreground">— {reviews[0]?.authorName}</p>
            </div>
          </div>
        </SectionCard>
      )}
      {/* Q1: Am I visible? Once verified, the answer moves down here. */}
      {business.isVerified && (
        <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-5">
          <BadgeCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
          <div>
            <p className="text-body font-semibold text-foreground">Verified &amp; listed</p>
            <p className="text-meta text-muted-foreground">
              You appear in the Services directory for pet owners nearby.
              {completeness.pct < 100 && ` Your profile is ${completeness.pct}% complete.`}
            </p>
          </div>
        </div>
      )}

      </div>
    </div>
    </div>
  )
}

function Row({
  tone,
  icon,
  title,
  sub,
  meta,
  onClick,
}: {
  tone: "critical" | "warning" | "good"
  icon: React.ReactNode
  title: string
  sub: string
  meta: string
  onClick: () => void
}) {
  const dot = tone === "critical" ? "bg-destructive" : tone === "warning" ? "bg-warning" : "bg-success"
  return (
    <button onClick={onClick} className="flex w-full items-center gap-4 py-4 text-left">
      <span className="flex-shrink-0 text-foreground">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-foreground">{title}</span>
        <span className="block text-meta text-muted-foreground">{sub}</span>
      </span>
      <span className="flex flex-shrink-0 items-center gap-2 text-meta text-foreground">
        <span className={`h-2 w-2 flex-shrink-0 rounded-full ${dot}`} />
        {meta}
      </span>
      <ChevronRight className="hidden h-5 w-5 flex-shrink-0 text-muted-foreground sm:block" />
    </button>
  )
}
