"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import { toast } from "sonner"
import { DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { usePublicBusiness, DAY_KEYS, DAY_LABEL, formatAddress, mapsUrl, formatPrice } from "@/lib/data/business"
import { useBusinessServices, useBusinessReviews, createBooking, type ServiceItem } from "@/lib/data/bookings"
import { usePets } from "@/lib/data"
import { userError } from "@/lib/user-error"
import { isClinicBusiness } from "@/lib/data/appointment-labels"
import { ContactLinks } from "@/components/screens/shared/contact-links"
import { ArrowLeft, CalendarPlus, Check, Loader2, MapPin, Phone, ReceiptText, Star } from "lucide-react"
import { BusinessImage } from "@/components/business-image"
import { InitialAvatar } from "@/components/initial-avatar"

/** Default the booking to tomorrow at 10:00 — a sane, always-valid slot. */
function defaultSlot(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(10, 0, 0, 0)
  // datetime-local wants local time without the timezone suffix
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function BusinessDetailScreen({
  businessId,
  onBack,
  onNavigate,
}: {
  businessId?: string
  onBack: () => void
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}) {
  const { data: biz, isLoading } = usePublicBusiness(businessId)
  const { data: services } = useBusinessServices(businessId)
  const { data: reviews } = useBusinessReviews(businessId)
  const [booking, setBooking] = useState<ServiceItem | null>(null)

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!biz) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <IOSNavBar title="Service" largeTitle={false} leftAction={<BackBtn onBack={onBack} />} />
        <p className="p-8 text-center text-body text-muted-foreground">This business isn&apos;t available.</p>
      </div>
    )
  }

  const active = services.filter((s) => s.active)
  /* A veterinary practice books through the vet scheduler (real slots, the
     practice confirms) — the same one My vets uses — not the catalog's
     free-text request, so a vet lives in one booking system. */
  const clinic = isClinicBusiness(biz)

  const priced = active.filter((s) => s.priceCents > 0)
  const cheapest = priced.length > 0 ? priced.reduce((a, b) => (b.priceCents < a.priceCents ? b : a)) : null
  const today = biz.hours?.[DAY_KEYS[(new Date().getDay() + 6) % 7]]
  const bookVet = () => onNavigate?.("my-vets", biz.id, undefined, "visits")
  const canBook = clinic ? !!onNavigate : active.length > 0
  /* The bar's Book takes you to where booking happens — the service list, or
     a practice's one "Book an appointment" — rather than silently picking the
     first service for you. */
  const toBooking = () =>
    document.getElementById("business-book")?.scrollIntoView({ behavior: "smooth", block: "start" })
  const bookingBar = (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-semibold text-foreground">
          {cheapest ? `From ${formatPrice(cheapest.priceCents, cheapest.currency)}` : biz.name}
        </p>
        <p className="truncate text-caption text-muted-foreground">
          {biz.openNow ? (today ? `Open until ${today.close}` : "Open now") : "Closed"}
        </p>
      </div>
      <Button className="flex-shrink-0 px-7" onClick={toBooking}>
        Book
      </Button>
    </>
  )

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="ios-scroll flex-1 pb-28 md:px-4 md:pb-12">
        {/* The picture runs edge to edge on a phone and the page rises over it. */}
        <div className="relative">
          <BusinessImage
            src={biz.logoUrl}
            category={biz.category}
            sizes="(min-width: 768px) 900px, 100vw"
            priority
            className="aspect-[5/4] w-full rounded-none border-0 md:aspect-[5/2] md:rounded-lg"
          />
          <button
            onClick={onBack}
            aria-label="Back"
            className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>

        <div className="relative -mt-6 rounded-t-2xl bg-background px-4 pt-6 md:mt-0 md:px-0 md:pt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-12">
          <div className="min-w-0 divide-y divide-border [&>*]:py-6 [&>*:first-child]:pt-0">
            <header>
              <h1 className="text-display text-foreground">{biz.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-muted-foreground">
                {biz.ratingCount > 0 && (
                  <>
                    <span className="flex items-center gap-1 font-semibold text-foreground">
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      {biz.ratingAvg.toFixed(1)}
                    </span>
                    <a href="#business-reviews" className="font-semibold text-foreground underline underline-offset-4">
                      {`${biz.ratingCount} review${biz.ratingCount === 1 ? "" : "s"}`}
                    </a>
                  </>
                )}
                <span>{[biz.category, biz.priceRange].filter(Boolean).join(" · ")}</span>
                <Badge variant={biz.openNow ? "success" : "idle"}>{biz.openNow ? "Open now" : "Closed"}</Badge>
              </p>
              {biz.description && <p className="mt-4 text-body text-foreground">{biz.description}</p>}
              {biz.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {biz.tags.map((t) => (
                    <Badge variant="neutral" key={t}>
                      {t}
                    </Badge>
                  ))}
                </div>
              )}
            </header>

            <div className="flex flex-col gap-4">
              {(formatAddress(biz) || biz.latitude != null) && (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
                  <div className="min-w-0">
                    <p className="text-body font-semibold text-foreground">{formatAddress(biz) ?? "View on map"}</p>
                    {biz.serviceRadiusM ? (
                      <p className="text-meta text-muted-foreground">
                        {`Serves up to ${Math.round(biz.serviceRadiusM / 1000)} km from here`}
                      </p>
                    ) : null}
                    <a
                      href={mapsUrl({ address: formatAddress(biz), latitude: biz.latitude, longitude: biz.longitude })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center text-meta font-semibold text-foreground underline underline-offset-4"
                    >
                      Directions
                    </a>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3">
                <ReceiptText className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
                <div className="min-w-0">
                  <p className="text-body font-semibold text-foreground">You pay the business directly</p>
                  <p className="text-meta text-muted-foreground">Nothing is charged here</p>
                </div>
              </div>
              <ContactBlock name={biz.name} phone={biz.contactPhone} email={biz.contactEmail} />
            </div>

            {clinic && (
              <section id="business-book" className="scroll-mt-4">
                <h2 className="text-title text-foreground">Book a vet visit</h2>
                <p className="mt-1 text-meta text-muted-foreground">
                  Pick a real time from {biz.name}&apos;s calendar. They confirm it, and it shows under My vets.
                </p>
                <Button variant="secondary" onClick={bookVet} disabled={!onNavigate} className="mt-4 w-full sm:w-auto">
                  <CalendarPlus className="h-4 w-4" /> Book an appointment
                </Button>
              </section>
            )}

            {/* Bookable catalog. For a practice, a price list (booking is above). */}
            <section id={clinic ? undefined : "business-book"} className="scroll-mt-4">
              <h2 className="mb-2 text-title text-foreground">{clinic ? "Prices" : "Services"}</h2>
              {active.length === 0 ? (
                <p className="text-body text-muted-foreground">This business hasn&apos;t published a service list yet.</p>
              ) : (
                <div className="flex flex-col">
                  {active.map((s) => (
                    <div key={s.id} className="flex items-center gap-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-body font-semibold text-foreground">{s.name}</p>
                        {s.description && <p className="text-meta text-muted-foreground">{s.description}</p>}
                        {s.durationMin ? (
                          <p className="text-meta text-muted-foreground">{`${s.durationMin} min`}</p>
                        ) : null}
                      </div>
                      <span className="flex-shrink-0 text-body font-semibold tabular-nums text-foreground">
                        {formatPrice(s.priceCents, s.currency)}
                      </span>
                      {!clinic && (
                        <Button size="sm" variant="secondary" aria-label={`Book ${s.name}`} onClick={() => setBooking(s)}>
                          Book
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {biz.hours && (
              <section>
                <h2 className="mb-2 text-title text-foreground">Hours</h2>
                {DAY_KEYS.map((d) => {
                  const v = biz.hours?.[d]
                  const isToday = DAY_KEYS[(new Date().getDay() + 6) % 7] === d
                  return (
                    <div
                      key={d}
                      className={`flex justify-between py-1.5 text-body ${isToday ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                    >
                      <span>{DAY_LABEL[d]}</span>
                      <span className="tabular-nums">{v ? `${v.open} – ${v.close}` : "Closed"}</span>
                    </div>
                  )
                })}
              </section>
            )}

            <section id="business-reviews" className="scroll-mt-4">
              <h2 className="mb-3 text-title text-foreground">
                Reviews{" "}
                {reviews.length > 0 && (
                  <span className="font-sans text-body font-normal text-muted-foreground">({reviews.length})</span>
                )}
              </h2>
              {reviews.length === 0 ? (
                <p className="text-body text-muted-foreground">No reviews yet.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {reviews.map((r) => (
                    <div key={r.id} className="rounded-lg border border-border bg-card p-4">
                      <span className="flex items-center gap-0.5" role="img" aria-label={`${r.rating} out of 5`}>
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${i <= r.rating ? "fill-foreground text-foreground" : "text-input"}`}
                          />
                        ))}
                      </span>
                      {r.comment && <p className="mt-2 text-body text-foreground">{r.comment}</p>}
                      <div className="mt-3 flex items-center gap-2.5">
                        <InitialAvatar name={r.authorName} size={32} />
                        <p className="text-meta text-muted-foreground">
                          {`${r.authorName}, ${new Date(r.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}`}
                        </p>
                      </div>
                      {r.ownerReply && (
                        <div className="mt-3 border-l-2 border-border pl-3">
                          <p className="text-caption font-semibold text-foreground">{biz.name}</p>
                          <p className="text-meta text-muted-foreground">{r.ownerReply}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {canBook && (
            <aside className="sticky top-6 hidden items-center gap-4 rounded-lg border border-border bg-card p-5 lg:flex">
              {bookingBar}
            </aside>
          )}
        </div>
      </main>

      {canBook && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-safe lg:hidden">
          <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3">{bookingBar}</div>
        </div>
      )}

      {booking && (
        <BookSheet business={biz.name} businessId={biz.id} services={active} initial={booking} onClose={() => setBooking(null)} />
      )}
    </div>
  )
}

/** How to reach the business. Nothing renders when it has given neither. */
function ContactBlock({ name, phone, email }: { name: string; phone: string | null; email: string | null }) {
  if (!phone && !email) return null
  return (
    <section id="business-contact" aria-label={`Contact ${name}`} className="flex items-start gap-3">
      <Phone className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
      <div className="min-w-0">
        <h2 className="font-sans text-body font-semibold tracking-normal text-foreground">Contact</h2>
        <ContactLinks phone={phone} email={email} className="mt-1" />
      </div>
    </section>
  )
}

function BackBtn({ onBack }: { onBack: () => void }) {
  return (
    <button onClick={onBack} className="flex items-center gap-1 text-body text-foreground">
      <ArrowLeft className="h-5 w-5" />
    </button>
  )
}

const FIELD =
  "w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none"

function BookSheet({
  business,
  businessId,
  services,
  initial,
  onClose,
}: {
  business: string
  businessId: string
  services: ServiceItem[]
  initial: ServiceItem
  onClose: () => void
}) {
  const { data: pets } = usePets()
  const [serviceId, setServiceId] = useState(initial.id)
  const service = services.find((s) => s.id === serviceId) ?? initial
  /* `null` until the person picks: with one pet, that pet is the answer, so
     it is chosen for them rather than "Not specified". */
  const [pickedPetId, setPetId] = useState<string | null>(null)
  const petId = pickedPetId ?? (pets.length === 1 ? pets[0].id : "")
  const [slot, setSlot] = useState(defaultSlot())
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit() {
    if (!slot) return toast.error("Pick a date and time.")
    setBusy(true)
    const { error } = await createBooking({
      businessId,
      serviceId: service.id,
      priceCents: service.priceCents,
      currency: service.currency,
      petId: petId || null,
      scheduledFor: new Date(slot).toISOString(),
      note,
    })
    setBusy(false)
    if (error) return toast.error("Couldn't send request", { description: userError(error, "Try again in a moment.") })
    setDone(true)
    toast.success("Request sent", { description: `${business} will confirm shortly.` })
  }

  return (
    // Escape and a tap outside close it like Cancel — but not while the
    // request is sending.
    <DialogLayer
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose()
      }}
      overlayClassName="flex items-end justify-center bg-black/40 sm:items-center"
      className="w-full max-w-md rounded-t-lg bg-card p-5 sm:rounded-lg"
    >
        {done ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center">
              <Check className="h-6 w-6 text-success" />
            </span>
            <DialogTitle className="text-title font-semibold leading-normal text-foreground">Booking requested</DialogTitle>
            <p className="text-meta text-muted-foreground">
              {business} has your request for {service.name}. You&apos;ll see it under My bookings.
            </p>
            <Button onClick={onClose} className="mt-1 w-full">
              Done
            </Button>
          </div>
        ) : (
          <>
            <DialogTitle className="text-title font-semibold leading-normal text-foreground">Book {service.name}</DialogTitle>
            <p className="mt-0.5 text-meta text-muted-foreground">
              {business} · {formatPrice(service.priceCents, service.currency)}
              {service.durationMin ? ` · ${service.durationMin} min` : ""}
            </p>

            <div className="mt-5 flex flex-col gap-4">
              {services.length > 1 && (
                <div>
                  <label htmlFor="book-service" className="mb-1.5 block text-meta font-semibold text-foreground">Service</label>
                  <select id="book-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)} className={FIELD}>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>{`${s.name} · ${formatPrice(s.priceCents, s.currency)}`}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="book-pet" className="mb-1.5 block text-meta font-semibold text-foreground">Which pet?</label>
                <select
                  id="book-pet"
                  value={petId}
                  onChange={(e) => setPetId(e.target.value)}
                  className={FIELD}
                >
                  <option value="">Not specified</option>
                  {pets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.breed ? `· ${p.breed}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="book-slot" className="mb-1.5 block text-meta font-semibold text-foreground">
                  Preferred date &amp; time
                </label>
                <input
                  id="book-slot"
                  type="datetime-local"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className={FIELD}
                />
              </div>

              <div>
                <label htmlFor="book-note" className="mb-1.5 block text-meta font-semibold text-foreground">
                  Anything they should know?
                </label>
                <textarea
                  id="book-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  placeholder="Nervous with dryers, prefers mornings…"
                  className={FIELD}
                />
              </div>

              <div className="flex items-center justify-between border-t border-border pt-4">
                <span className="text-body font-semibold text-foreground">Total</span>
                <span className="text-title font-bold text-foreground">{formatPrice(service.priceCents, service.currency)}</span>
              </div>

              <div className="flex gap-2">
                <Button variant="secondary" onClick={onClose} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={submit} disabled={busy} className="flex-1">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Request
                </Button>
              </div>
              <p className="text-center text-caption text-muted-foreground">
                You pay {business} directly after the service.
              </p>
            </div>
          </>
        )}
    </DialogLayer>
  )
}
