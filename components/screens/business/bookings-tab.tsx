"use client"

import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import {
  setBookingStatus,
  markBookingPaid,
  businessCancelBooking,
  fetchBookingContact,
  BOOKING_STATUS_LABEL,
  type BookingStatus,
  type OwnerBooking,
} from "@/lib/data/bookings"
import { formatPrice } from "@/lib/data/business"
import { bookingContactState } from "@/lib/data/business-contact"
import { BOOKING_SEGMENTS, REPLY_TARGET_HOURS, segmentOf, type BookingSegment } from "@/lib/data/business-bookings"
import type { BookingContact } from "@/lib/data/cancel-errors"
import { ContactLinks } from "@/components/screens/shared/contact-links"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Badge } from "@/components/ui/badge"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { Button } from "@/components/ui/button"
import { SectionCard } from "@/components/ui/section-card"
import { EmptyState } from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { LoadError } from "@/components/ui/load-error"
import { TextInput } from "./business-ui"
import { Clock } from "lucide-react"

// Requests, Upcoming, In progress, To collect (done but unpaid), History —
// lib/data/business-bookings.ts, so the dashboard files a booking the same way.
type Segment = BookingSegment
const SEGMENTS = BOOKING_SEGMENTS

// A status is a Badge variant; the words stay dark.
const STATUS_BADGE: Record<BookingStatus, "idle" | "brand" | "success" | "warning" | "danger" | "info"> = {
  requested: "warning",
  confirmed: "info",
  in_progress: "info",
  completed: "success",
  paid: "success",
  declined: "danger",
  cancelled: "idle",
}

function hoursSince(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 3_600_000
}
function when(iso: string | null): string {
  if (!iso) return "No date set"
  const d = new Date(iso)
  return d.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
}

export function BookingsTab({
  query,
  focusId,
}: {
  /** Read once by the console, so this tab, the dashboard and the badge agree. */
  query: { data: OwnerBooking[]; isLoading: boolean; error: string | null; refetch: () => void }
  /** A booking to open at: its segment is picked and it is scrolled into view. */
  focusId?: string | null
}) {
  const { data: bookings, isLoading, error, refetch } = query
  const [seg, setSeg] = useState<Segment>("requests")
  const [busy, setBusy] = useState<string | null>(null)
  const [decliningId, setDecliningId] = useState<string | null>(null)
  const [reason, setReason] = useState("")
  const [cancelling, setCancelling] = useState<OwnerBooking | null>(null)

  const counts = useMemo(() => {
    const m: Record<Segment, number> = { requests: 0, upcoming: 0, active: 0, collect: 0, history: 0 }
    for (const s of SEGMENTS) m[s.id] = bookings.filter((b) => s.statuses.includes(b.status)).length
    return m
  }, [bookings])

  // Opened from the dashboard at one booking: show its segment, once.
  const focused = focusId ? bookings.find((b) => b.id === focusId) : undefined
  const [focusDone, setFocusDone] = useState<string | null>(null)
  if (focused && focusDone !== focused.id) {
    setSeg(segmentOf(focused.status))
    setFocusDone(focused.id)
  }

  // Requests decay — default to the tab that actually needs attention.
  const [autoPicked, setAutoPicked] = useState(false)
  if (!autoPicked && !isLoading && !focused && counts.requests === 0 && bookings.length > 0) {
    setSeg("upcoming")
    setAutoPicked(true)
  }

  // Then bring that booking into view, after its segment has rendered.
  useEffect(() => {
    if (!focusDone) return
    document.getElementById(`booking-${focusDone}`)?.scrollIntoView({ block: "center", behavior: "smooth" })
  }, [focusDone])

  // Recording a payment is the business's word that money changed hands, so it asks first.
  const [paying, setPaying] = useState<OwnerBooking | null>(null)
  async function recordPaid(b: OwnerBooking): Promise<{ error: string | null }> {
    const { error: e } = await markBookingPaid(b.id)
    if (e) return { error: e }
    toast.success("Payment recorded")
    refetch()
    return { error: null }
  }

  const list = bookings.filter((b) => SEGMENTS.find((s) => s.id === seg)!.statuses.includes(b.status))

  async function act(id: string, label: string, fn: () => Promise<{ error: string | null }>): Promise<void> {
    setBusy(id)
    const { error: e } = await fn()
    setBusy(null)
    if (e) {
      toast.error(`${label} failed`, { description: e })
      return
    }
    toast.success(label)
    refetch()
  }

  /* Cancelling goes through business_cancel_booking, never a plain status
     update: the RPC records who cancelled and why, and that is what tells the
     customer. The dialog keeps a failure on screen, so only success toasts. */
  async function cancelWithReason(b: OwnerBooking, why: string | null): Promise<{ error: string | null }> {
    const { error: e } = await businessCancelBooking(b.id, why ?? "")
    if (e) return { error: e }
    toast.success("Booking cancelled")
    refetch()
    return { error: null }
  }

  if (isLoading) return <Spinner />
  if (error) return <LoadError message={error} onRetry={refetch} />

  return (
    <div className="space-y-5">
      <SegmentedTabs
        label="Bookings"
        active={seg}
        onChange={(id) => {
          setSeg(id)
          setAutoPicked(true)
        }}
        tabs={SEGMENTS.map((t) => ({ id: t.id, label: t.label, count: counts[t.id] || undefined }))}
      />

      {list.length === 0 ? (
        <EmptyState
         
          title={seg === "requests" ? "No new requests" : "Nothing here yet"}
          detail={seg === "requests" ? "New booking requests from residents land here." : undefined}
        />
      ) : (
        <div className="space-y-4">
          {list.map((b) => (
            <BookingCard
              key={b.id}
              b={b}
              focused={b.id === focusDone}
              onStartPaid={() => setPaying(b)}
              busy={busy === b.id}
              declining={decliningId === b.id}
              reason={reason}
              setReason={setReason}
              onStartDecline={() => {
                setDecliningId(b.id)
                setReason("")
              }}
              onCancelDecline={() => setDecliningId(null)}
              onAct={act}
              onDeclined={() => setDecliningId(null)}
              onStartCancel={() => setCancelling(b)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={paying !== null}
        onOpenChange={(open) => !open && setPaying(null)}
        title="Record this booking as paid?"
        description={
          paying
            ? `Only do this once ${paying.customerName} has paid you ${formatPrice(paying.amountCents, paying.currency)} — it is your record that they did. Nothing is charged.`
            : ""
        }
        confirmLabel="Mark paid"
        onConfirm={() => (paying ? recordPaid(paying) : Promise.resolve({ error: null }))}
      />

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancel this booking?"
        description={
          cancelling
            ? `This cancels ${cancelling.serviceName ?? "the booking"} for ${cancelling.customerName}. They're told, with your reason.`
            : ""
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        tone="danger"
        reason={{ label: "Reason (the customer sees this)", required: true, placeholder: "Groomer is out sick that day" }}
        onConfirm={(why) => (cancelling ? cancelWithReason(cancelling, why) : Promise.resolve({ error: null }))}
      />
    </div>
  )
}

function BookingCard({
  b,
  focused,
  onStartPaid,
  busy,
  declining,
  reason,
  setReason,
  onStartDecline,
  onCancelDecline,
  onAct,
  onDeclined,
  onStartCancel,
}: {
  b: OwnerBooking
  /** The booking the dashboard opened: outlined so the eye lands on it. */
  focused: boolean
  onStartPaid: () => void
  busy: boolean
  declining: boolean
  reason: string
  setReason: (v: string) => void
  onStartDecline: () => void
  onCancelDecline: () => void
  onAct: (id: string, label: string, fn: () => Promise<{ error: string | null }>) => Promise<void>
  onDeclined: () => void
  onStartCancel: () => void
}) {
  const age = hoursSince(b.createdAt)
  const overdue = b.status === "requested" && age > REPLY_TARGET_HOURS

  return (
    <div id={`booking-${b.id}`} className={focused ? "scroll-mt-24 rounded-lg ring-2 ring-ring" : "scroll-mt-24"}>
    <SectionCard>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <Badge variant={STATUS_BADGE[b.status]}>{BOOKING_STATUS_LABEL[b.status]}</Badge>
          <p className="text-title font-headline font-semibold text-foreground">
            {b.serviceName ?? "Service"}, {b.petName ?? "Pet"}
          </p>
          <p className="text-meta text-foreground">
            {when(b.scheduledFor)}
            {b.durationMin ? ` · ${b.durationMin} min` : ""}
          </p>
          <p className="text-meta text-muted-foreground">
            {b.customerName}
            {b.petBreed ? ` · ${b.petBreed}` : ""}
          </p>
          {b.note && <p className="mt-2 text-body text-foreground">“{b.note}”</p>}
          {b.declinedReason && (
            <p className="mt-1.5 text-meta text-foreground">Declined: {b.declinedReason}</p>
          )}
          <CustomerContact bookingId={b.id} status={b.status} name={b.customerName} />
        </div>

        {/* The customer pays this price to you; Pet10x bills its fee separately.
            What you keep is always visible before accepting. */}
        <div className="text-right">
          <p className="font-headline text-title font-semibold tabular-nums text-foreground">{formatPrice(b.amountCents, b.currency)}</p>
          <p className="text-meta text-muted-foreground">
            −{formatPrice(b.commissionCents, b.currency)} Pet10x fee
          </p>
          <p className="text-meta font-semibold text-foreground">
            {formatPrice(b.amountCents - b.commissionCents, b.currency)} you keep
          </p>
        </div>
      </div>

      {b.status === "requested" && (
        <p className={`mt-3 flex items-center gap-2 text-meta ${overdue ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
          <Clock className={`h-4 w-4 ${overdue ? "text-destructive" : ""}`} />
          {overdue ? "Overdue — " : ""}
          requested {age < 1 ? "just now" : `${Math.floor(age)}h ago`} · 4h response target
        </p>
      )}

      {declining ? (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <TextInput value={reason} onChange={setReason} placeholder="Reason (shared with the customer)" />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              loading={busy}
              onClick={() =>
                onAct(b.id, "Booking declined", () =>
                  setBookingStatus(b.id, "declined", { declinedReason: reason.trim() || "Unavailable" }),
                ).then(onDeclined)
              }
            >
              Confirm decline
            </Button>
            <Button size="sm" variant="quiet" onClick={onCancelDecline}>
              Keep
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {b.status === "requested" && (
            <>
              <Action busy={busy} tone="accept" label="Accept"
                onClick={() => onAct(b.id, "Booking confirmed", () => setBookingStatus(b.id, "confirmed"))} />
              <Action busy={busy} tone="deny" label="Decline" onClick={onStartDecline} />
            </>
          )}
          {b.status === "confirmed" && (
            <>
              <Action busy={busy} tone="accept" label="Start job"
                onClick={() => onAct(b.id, "Job started", () => setBookingStatus(b.id, "in_progress"))} />
              <Action busy={busy} tone="neutral" label="Cancel" onClick={onStartCancel} />
            </>
          )}
          {b.status === "in_progress" && (
            <Action busy={busy} tone="accept" label="Mark complete"
              onClick={() => onAct(b.id, "Job completed", () => setBookingStatus(b.id, "completed"))} />
          )}
          {b.status === "completed" && (
            <>
              {/* The customer pays you directly; marking it paid is your record that they did. */}
              <p className="w-full text-meta font-semibold text-foreground">
                Completed — collect {formatPrice(b.amountCents, b.currency)}
              </p>
              <Action busy={busy} tone="money" label="Mark paid" onClick={onStartPaid} />
            </>
          )}
        </div>
      )}
    </SectionCard>
    </div>
  )
}

/**
 * The customer's phone and email, once the booking is confirmed. Fetched per
 * card, and only for a status business_booking_contact answers, so a request
 * never asks and a cancelled booking never shows stale details. Keyed on the
 * status: confirming a request fetches on the next render.
 */
function CustomerContact({ bookingId, status, name }: { bookingId: string; status: BookingStatus; name: string }) {
  const state = bookingContactState(status)
  const [loaded, setLoaded] = useState<{ key: string; contact: BookingContact | null; error: string | null } | null>(null)
  const key = `${bookingId}:${status}`

  useEffect(() => {
    if (state !== "shared") return
    let live = true
    void fetchBookingContact(bookingId).then(({ email, phone, error }) => {
      if (live) setLoaded({ key, contact: error ? null : { email, phone }, error })
    })
    return () => {
      live = false
    }
  }, [bookingId, key, state])

  if (state === "after_confirm") {
    return <p className="mt-1.5 text-meta text-muted-foreground">Contact shared once you confirm</p>
  }
  if (state !== "shared") return null
  const current = loaded?.key === key ? loaded : null
  if (!current) return <p className="mt-1.5 text-meta text-muted-foreground">Loading contact details…</p>
  if (current.error) return <p className="mt-1.5 text-meta text-muted-foreground">{current.error}</p>
  if (!current.contact?.phone && !current.contact?.email) {
    return <p className="mt-1.5 text-meta text-muted-foreground">{name} hasn&apos;t added a phone or email.</p>
  }
  return (
    <div className="mt-1.5">
      <ContactLinks phone={current.contact.phone} email={current.contact.email} />
    </div>
  )
}

function Action({
  label,
  onClick,
  busy,
  tone,
}: {
  label: string
  onClick: () => void
  busy: boolean
  tone: "accept" | "deny" | "neutral" | "money"
}) {
  // Accept and money are the forward steps (primary); deny and cancel are
  // secondary, with the red on the icon rather than the words.
  const forward = tone === "accept" || tone === "money"
  return (
    <Button size="sm" variant={forward ? "primary" : "secondary"} onClick={onClick} loading={busy}>
      {label}
    </Button>
  )
}
