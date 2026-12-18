"use client"

import { Badge, TONE_VARIANT } from "@/components/ui/badge"
import { ErrorText } from "@/components/ui/error-text"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import { toast } from "sonner"
import { DialogDescription, DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { BusinessImage } from "@/components/business-image"
import { NavBackButton } from "@/components/nav-back-button"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { IOSNavBar } from "@/components/ios-nav-bar"
import {
  useMyBookings,
  cancelBooking,
  submitReview,
  BOOKING_STATUS_LABEL,
  type BookingStatus,
  type CustomerBooking,
} from "@/lib/data/bookings"
import { formatPrice } from "@/lib/data/business"
import { bookingContactState } from "@/lib/data/business-contact"
import { userError } from "@/lib/user-error"
import { ContactLinks } from "@/components/screens/shared/contact-links"
import { useMyVetAppointments, type OwnerAppointment } from "@/lib/data/owner-vets"
import { appointmentLabel, appointmentTone } from "@/lib/data/appointment-labels"
import { isVetVisitUpcoming, orderForTab } from "@/lib/booking-list"
import { Loader2, Star, Inbox } from "lucide-react"

const STATUS_VARIANT: Record<BookingStatus, "warning" | "brand" | "info" | "success" | "danger" | "idle"> = {
  requested: "warning",
  confirmed: "success",
  in_progress: "info",
  completed: "success",
  paid: "success",
  declined: "danger",
  cancelled: "idle",
}

const STATUS_HINT: Partial<Record<BookingStatus, string>> = {
  requested: "Waiting for the business to confirm",
  confirmed: "Confirmed — see you then",
  in_progress: "Happening now",
  completed: "All done — pay the business directly",
  paid: "Paid",
}

const TEXT_ACTION =
  "-my-2 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4 disabled:opacity-60"

/** Still to happen: not finished, not called off. */
const isUpcoming = (s: BookingStatus) => s === "requested" || s === "confirmed" || s === "in_progress"

const formatWhen = (at: string) =>
  new Date(at).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })

/** One row of the list: a service booking, or a vet visit read the way My vets reads it. */
type Row =
  | { kind: "service"; id: string; at: string | null; booking: CustomerBooking }
  | { kind: "vet"; id: string; at: string | null; visit: OwnerAppointment }

export function MyBookingsScreen({
  onBack,
  onNavigate,
}: {
  onBack: () => void
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}) {
  const { data: bookings, isLoading: bookingsLoading, refetch } = useMyBookings()
  /* Vet visits live in the vet scheduler, not the service catalog, but they
     are bookings all the same: one list, each marked "Vet". Changing one
     still happens in My vets. */
  const vetVisits = useMyVetAppointments()
  const isLoading = bookingsLoading || vetVisits.isLoading
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming")
  const shown = orderForTab<Row>(
    [
      ...bookings
        .filter((b) => isUpcoming(b.status) === (tab === "upcoming"))
        .map((b): Row => ({ kind: "service", id: b.id, at: b.scheduledFor, booking: b })),
      ...vetVisits.data
        .filter((a) => isVetVisitUpcoming(a.status) === (tab === "upcoming"))
        .map((a): Row => ({ kind: "vet", id: a.id, at: a.startsAt, visit: a })),
    ],
    tab,
  )
  const [busy, setBusy] = useState<string | null>(null)
  const [reviewing, setReviewing] = useState<CustomerBooking | null>(null)
  const [cancelling, setCancelling] = useState<CustomerBooking | null>(null)
  /* The booking whose cancel was refused because it has moved on. Its card
     shows the business's contact details and a line pointing at them. */
  const [blocked, setBlocked] = useState<string | null>(null)

  /* The dialog shows a failure in place and stays open, so the toast is only
     for success. cancelBooking maps every refusal to a sentence — the
     database's text never reaches the dialog. */
  async function cancel(b: CustomerBooking): Promise<{ error: string | null }> {
    setBusy(b.id)
    const { error, contactBusiness } = await cancelBooking(b.id)
    setBusy(null)
    /* "Contact the business" is only useful with a way to do it: when the
       business gave one, close the dialog and say so on the card, beside the
       number. Otherwise the sentence stays in the dialog. */
    if (error && contactBusiness && (b.businessPhone || b.businessEmail)) {
      setBlocked(b.id)
      refetch()
      return { error: null }
    }
    if (error) return { error }
    toast.success("Booking cancelled")
    refetch()
    return { error: null }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="My bookings"
        largeTitle={false}
        leftAction={<NavBackButton onClick={onBack} />}
      />

      <main className="ios-scroll flex-1 px-4 pb-24 pt-3">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : bookings.length === 0 && vetVisits.data.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <Inbox className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="mt-3 text-title text-foreground">No bookings yet</p>
            <p className="mt-1 text-meta text-muted-foreground">
              Book groomers and walkers in Services. Vet appointments are under My vets.
            </p>
            {onNavigate && (
              <Button onClick={() => onNavigate("services")} className="mt-4">
                Find a service
              </Button>
            )}
            {vetVisits.error && <p className="mt-3 text-meta text-muted-foreground">{vetVisits.error}</p>}
          </div>
        ) : (
          <>
            <SegmentedTabs
              label="Bookings"
              active={tab}
              onChange={setTab}
              tabs={[
                { id: "upcoming", label: "Upcoming" },
                { id: "past", label: "Past" },
              ]}
            />
            {/* Service bookings still show when vet visits fail to load. */}
            {vetVisits.error && <p className="mt-4 text-meta text-muted-foreground">{vetVisits.error}</p>}
            {shown.length === 0 && (
              <p className="py-10 text-center text-body text-muted-foreground">
                {tab === "upcoming" ? "Nothing coming up." : "No past bookings."}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-3">
              {shown.map((row) => {
                if (row.kind === "vet") {
                  const a = row.visit
                  return (
                    <div key={`vet-${a.id}`} className="rounded-lg border border-border bg-card">
                      <div className="flex items-start gap-4 p-4">
                        <BusinessImage category="Veterinary" sizes="88px" className="h-[88px] w-[88px] flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="info">Vet</Badge>
                            <Badge variant={TONE_VARIANT[appointmentTone(a.status)]}>{appointmentLabel(a.status)}</Badge>
                          </span>
                          <p className="mt-0.5 text-body font-semibold text-foreground">
                            {a.reason?.trim() || "Vet visit"}
                            {a.petName ? ` for ${a.petName}` : ""}
                          </p>
                          <p className="text-meta text-muted-foreground">{formatWhen(a.startsAt)}</p>
                          <p className="text-meta text-muted-foreground">{a.businessName}</p>
                        </div>
                      </div>
                      {onNavigate && (
                        <div className="border-t border-border px-4 py-3">
                          <button
                            onClick={() => onNavigate("my-vets", undefined, undefined, "visits")}
                            className={TEXT_ACTION}
                          >
                            Manage in My vets
                          </button>
                        </div>
                      )}
                    </div>
                  )
                }
                const b = row.booking
                const canCancel = b.status === "requested" || b.status === "confirmed"
                const canReview = (b.status === "completed" || b.status === "paid") && b.businessId
                return (
                  <div key={b.id} className="rounded-lg border border-border bg-card">
                    <div className="flex items-start gap-4 p-4">
                      <BusinessImage category={b.businessCategory} sizes="88px" className="h-[88px] w-[88px] flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <Badge variant={STATUS_VARIANT[b.status]}>{BOOKING_STATUS_LABEL[b.status]}</Badge>
                        <p className="mt-0.5 text-body font-semibold text-foreground">
                          {b.serviceName ?? "Service"}
                          {b.petName ? ` for ${b.petName}` : ""}
                        </p>
                        {b.scheduledFor && (
                          <p className="text-meta text-muted-foreground">{formatWhen(b.scheduledFor)}</p>
                        )}
                        <p className="text-meta text-muted-foreground">
                          {b.businessName}, {formatPrice(b.amount * 100, b.currency)}
                        </p>
                        {STATUS_HINT[b.status] && (
                          <p className="mt-1 text-meta text-muted-foreground">{STATUS_HINT[b.status]}</p>
                        )}
                        {b.declinedReason && <p className="mt-1 text-meta text-foreground">{b.declinedReason}</p>}
                        {blocked === b.id && (
                          <ErrorText className="mt-1 text-meta">
                            This booking can&apos;t be cancelled any more.{" "}
                            <a href={`#booking-contact-${b.id}`} className="font-semibold underline underline-offset-2">
                              Contact {b.businessName}
                            </a>
                            .
                          </ErrorText>
                        )}
                        {/* Once confirmed, both sides can reach each other — the
                            business sees the customer's details from the same point. */}
                        {(bookingContactState(b.status) === "shared" || blocked === b.id) &&
                          (b.businessPhone || b.businessEmail) && (
                            <div id={`booking-contact-${b.id}`} className="mt-2">
                              <ContactLinks phone={b.businessPhone} email={b.businessEmail} />
                            </div>
                          )}
                      </div>
                    </div>
                    {(canCancel || canReview) && (
                      <div className="border-t border-border px-4 py-3">
                        {canCancel && (
                          <button onClick={() => setCancelling(b)} disabled={busy === b.id} className={TEXT_ACTION}>
                            {busy === b.id ? "Cancelling…" : "Cancel booking"}
                          </button>
                        )}
                        {canReview &&
                          (b.reviewId ? (
                            <span className="flex items-center gap-1.5 text-meta text-muted-foreground">
                              <Star className="h-4 w-4 fill-foreground text-foreground" /> You rated {b.reviewRating}/5
                            </span>
                          ) : (
                            <button onClick={() => setReviewing(b)} className={TEXT_ACTION}>
                              Leave a review
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </main>

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancel this booking?"
        description={
          cancelling
            ? `This cancels your ${cancelling.serviceName ?? "booking"} with ${cancelling.businessName}. The business is told.`
            : ""
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        tone="danger"
        onConfirm={() => (cancelling ? cancel(cancelling) : Promise.resolve({ error: null }))}
      />

      {reviewing?.businessId && (
        <ReviewSheet
          booking={{ ...reviewing, businessId: reviewing.businessId }}
          onClose={() => setReviewing(null)}
          onDone={() => {
            setReviewing(null)
            refetch()
          }}
        />
      )}
    </div>
  )
}

function ReviewSheet({
  booking,
  onClose,
  onDone,
}: {
  booking: CustomerBooking & { businessId: string }
  onClose: () => void
  onDone: () => void
}) {
  // No stars until the person picks some: a default of five put words in their mouth.
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState("")
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (rating < 1) return
    setBusy(true)
    const { error } = await submitReview({
      businessId: booking.businessId,
      bookingId: booking.id,
      rating,
      comment,
    })
    setBusy(false)
    if (error) return toast.error("Couldn't post review", { description: userError(error, "Try again in a moment.") })
    toast.success("Thanks for the review!")
    onDone()
  }

  return (
    // Escape and a tap outside close it like "Not now" — but not mid-post,
    // so a slow save can't be abandoned half-way.
    <DialogLayer
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose()
      }}
      described
      overlayClassName="flex items-end justify-center bg-black/40 sm:items-center"
      className="w-full max-w-md rounded-t-lg bg-card p-5 sm:rounded-lg"
    >
        <DialogTitle className="text-title font-semibold leading-normal text-foreground">Review {booking.businessName}</DialogTitle>
        <DialogDescription className="mt-0.5 text-meta text-muted-foreground">{booking.serviceName}</DialogDescription>

        <div className="mt-4 flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              onClick={() => setRating(i)}
              aria-label={`${i} star${i === 1 ? "" : "s"}`}
              aria-pressed={i <= rating}
              className="flex min-h-11 min-w-11 items-center justify-center"
            >
              <Star className={`h-9 w-9 ${i <= rating ? "fill-foreground text-foreground" : "text-muted-foreground"}`} />
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          aria-label="Your review"
          placeholder="How did it go?"
          className="mt-4 w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
        />

        <div className="mt-3 flex gap-2">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            Not now
          </Button>
          <Button onClick={submit} disabled={busy || rating < 1} className="flex-1">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Post review
          </Button>
        </div>
    </DialogLayer>
  )
}
