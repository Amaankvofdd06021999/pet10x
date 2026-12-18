import type { BookingStatus, OwnerBooking, ReviewItem } from "./bookings"
import { formatPrice } from "./business"

/**
 * The business console's bookings, sorted into the places they wait. A job
 * that is done but not yet paid has its own "To collect" view rather than
 * sitting in History, where it would be easy to forget.
 */
export type BookingSegment = "requests" | "upcoming" | "active" | "collect" | "history"

export const BOOKING_SEGMENTS: { id: BookingSegment; label: string; statuses: BookingStatus[] }[] = [
  { id: "requests", label: "Requests", statuses: ["requested"] },
  { id: "upcoming", label: "Upcoming", statuses: ["confirmed"] },
  { id: "active", label: "In progress", statuses: ["in_progress"] },
  { id: "collect", label: "To collect", statuses: ["completed"] },
  { id: "history", label: "History", statuses: ["paid", "declined", "cancelled"] },
]

export function segmentOf(status: BookingStatus): BookingSegment {
  return BOOKING_SEGMENTS.find((s) => s.statuses.includes(status))?.id ?? "history"
}

/** A request should be answered within this many hours. */
export const REPLY_TARGET_HOURS = 4

export function replyMeta(hoursWaiting: number): string {
  return hoursWaiting > REPLY_TARGET_HOURS ? "Overdue" : `Reply within ${REPLY_TARGET_HOURS} hours`
}

/** The Bookings tab's badge: open requests, once loaded. Never "0" or a guess. */
export function requestBadge(
  bookings: { status: BookingStatus }[],
  state: { isLoading: boolean; error: string | null },
): number | undefined {
  if (state.isLoading || state.error) return undefined
  const n = bookings.filter((b) => b.status === "requested").length
  return n > 0 ? n : undefined
}

export function awaitingReply<T extends { ownerReply: string | null }>(reviews: T[]): T[] {
  return reviews.filter((r) => !r.ownerReply)
}

/**
 * One row of the dashboard's "Needs you now". Each names the exact booking or
 * review it is about, so opening it goes straight there. Lower priority comes
 * first: overdue requests, then requests, then money to collect, then reviews.
 */
export type DashboardTask = {
  id: string
  kind: "request" | "payment" | "review"
  bookingId?: string
  title: string
  sub: string
  meta: string
  tone: "critical" | "warning" | "good"
  priority: number
}

type TaskBooking = Pick<
  OwnerBooking,
  "id" | "status" | "createdAt" | "amountCents" | "currency" | "customerName" | "petName" | "serviceName"
>
type TaskReview = Pick<ReviewItem, "id" | "ownerReply" | "rating" | "authorName" | "comment">

export function dashboardTasks(bookings: TaskBooking[], reviews: TaskReview[], now: number = Date.now()): DashboardTask[] {
  const out: DashboardTask[] = []
  // Oldest first, so within one priority the request that has waited longest
  // leads (the list arrives newest first).
  const oldestFirst = [...bookings].sort(
    (x, y) => new Date(x.createdAt).getTime() - new Date(y.createdAt).getTime(),
  )
  for (const b of oldestFirst) {
    if (b.status === "requested") {
      const hrs = (now - new Date(b.createdAt).getTime()) / 3_600_000
      const overdue = hrs > REPLY_TARGET_HOURS
      out.push({
        id: `request:${b.id}`,
        kind: "request",
        bookingId: b.id,
        title: `Booking request — ${b.petName ?? "pet"}, ${b.serviceName ?? "service"}`,
        sub: `${b.customerName} · requested ${hrs < 1 ? "just now" : `${Math.floor(hrs)}h ago`}`,
        meta: replyMeta(hrs),
        tone: overdue ? "critical" : "warning",
        priority: overdue ? 0 : 1,
      })
    } else if (b.status === "completed") {
      out.push({
        id: `payment:${b.id}`,
        kind: "payment",
        bookingId: b.id,
        title: `Completed — collect ${formatPrice(b.amountCents, b.currency)}`,
        sub: `${b.serviceName ?? "Service"} for ${b.customerName}`,
        meta: "Mark paid",
        tone: "warning",
        priority: 2,
      })
    }
  }
  for (const r of awaitingReply(reviews)) {
    out.push({
      id: `review:${r.id}`,
      kind: "review",
      title: `New ${r.rating}★ review from ${r.authorName}`,
      sub: r.comment ?? "Reply to build trust with future customers",
      meta: "Reply",
      tone: "good",
      priority: 3,
    })
  }
  return out
}
