"use client"

import { ErrorText } from "@/components/ui/error-text"
import { useEffect, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { Check, ChevronDown, Copy, ShieldCheck, X } from "lucide-react"
import { usePets } from "@/lib/data"
import {
  useMyVetShares, useVetDirectory, usePendingLinkRequests, usePendingShareRequests,
  useClinicRecords, useMyVetAppointments, useMyInvoices, grantShare, revokeShare, createDeskCode,
  decideLinkRequest, decideShareRequest, bookVetAppointment, approveEstimate,
  ownerCancelAppointment, ownerDeclineEstimate,
  SCOPE_LABELS, DEFAULT_SCOPES,
  type VetShare, type OwnerAppointment,
} from "@/lib/data/owner-vets"
import { Badge, TONE_VARIANT } from "@/components/ui/badge"
import { appointmentLabel, appointmentTone, canOwnerCancel } from "@/lib/data/appointment-labels"
import type { Slot } from "@/lib/data/clinic/schedule"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  groupBills, billLabel, ownerBillStatus, isUnpaid, lineTotalCents,
  type OwnerBill,
} from "@/lib/data/owner-bills"
import { MY_VETS_TABS, type MyVetsTab } from "@/lib/navigation"
import { useAppointmentTypes, useAvailableSlots } from "@/lib/data/clinic/schedule"
import { formatDateShort, formatTime, formatMoney, todayISO, addDaysISO } from "@/lib/data/clinic/time"
import { Spinner } from "@/components/ui/spinner"
import { LoadError } from "@/components/ui/load-error"
import { EmptyState } from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { NativeSelect } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"

const TEXT_ACTION =
  "-my-2 flex min-h-11 flex-shrink-0 items-center text-meta font-semibold text-foreground underline underline-offset-4"

/** "Vaccinations, medications, visit notes": what a practice may see, in words. */
const scopeList = (scopes: string[]) => scopes.map((s) => SCOPE_LABELS[s]?.label ?? s).join(", ")

/**
 * "Who can see my dog's records?" answered in three seconds, and undone in one
 * tap. Everything a practice can see is a row with a scope list and an expiry.
 *
 * `initialTab` is how a `my-vets:bills` notification lands on Bills
 * (`lib/navigation.ts`): it scrolls that part of the page into view.
 *
 * `practiceId` is a vet's page in Services asking to book there ("Book an
 * appointment"): the screen opens with the booking picker already on
 * that practice.
 */
export function MyVetsScreen({
  onBack,
  initialTab,
  practiceId,
}: {
  onBack?: () => void
  initialTab?: string
  practiceId?: string
}) {
  const pets = usePets()
  const shares = useMyVetShares()
  const links = usePendingLinkRequests()
  const shareReqs = usePendingShareRequests()
  const records = useClinicRecords()
  const appts = useMyVetAppointments()
  const bills = useMyInvoices()
  const [shareOpen, setShareOpen] = useState(false)
  const [codeFor, setCodeFor] = useState<string | null>(null)
  const [code, setCode] = useState<string | null>(null)
  const [bookOpen, setBookOpen] = useState(() => Boolean(practiceId))
  /* A failed decision or code, in words on the page — never a browser alert. */
  const [notice, setNotice] = useState<string | null>(null)
  const [stopping, setStopping] = useState<VetShare | null>(null)
  const [cancelling, setCancelling] = useState<OwnerAppointment | null>(null)
  /* The clock the Cancel button is judged against, read once per visit to the
     screen. owner_cancel_appointment is the authority: a visit that crosses
     the 2-hour line while the screen is open gets its "call the practice"
     sentence in the dialog. */
  const [now] = useState(() => new Date())
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone

  /* A notification can point at one part of the page. Scrolled to once, after
     the parts above it have their real height. */
  const settled = !shares.isLoading && !records.isLoading && !appts.isLoading && !bills.isLoading
  const target = MY_VETS_TABS.includes(initialTab as MyVetsTab) ? (initialTab as MyVetsTab) : null
  useEffect(() => {
    if (settled && target) document.getElementById(`vets-${target}`)?.scrollIntoView({ block: "start" })
  }, [settled, target])

  const pending = links.data.length + shareReqs.data.length
  /* Everything a practice is waiting on the owner for — a link, a share, an
     estimate — in one block at the top, before the desk code. */
  const awaitingEstimates = bills.isLoading || bills.error ? 0 : groupBills(bills.data).awaiting.length
  const needsAnswer = pending + awaitingEstimates > 0
  const showTop = needsAnswer || notice !== null

  async function stopSharing(s: VetShare): Promise<{ error: string | null }> {
    const res = await revokeShare(s.shareId)
    if (res.error) return { error: res.error }
    toast.success(`${s.businessName} can no longer see anything new about ${s.petName}`)
    shares.refetch()
    return { error: null }
  }

  async function cancelVisit(a: OwnerAppointment, reason: string | null): Promise<{ error: string | null }> {
    const res = await ownerCancelAppointment(a.id, reason)
    if (res.error) return { error: res.error }
    toast.success("Visit cancelled. The practice has been told.")
    appts.refetch()
    return { error: null }
  }

  return (
    <div className="flex min-w-0 flex-col">
      <IOSNavBar title="My vets" leftAction={onBack ? <NavBackButton onClick={onBack} /> : <span />} />

      <div className="flex flex-col gap-9 px-4 pb-24 pt-1 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12">
        {showTop && (
          <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-1">
          {notice && (
            <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-4 text-body text-foreground">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="-m-2 flex-shrink-0 p-2">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}

          {needsAnswer && (
            <Section title="Needs your answer" subtitle="A practice has asked for something">
          {pending > 0 && (
          <ul className="mb-4 divide-y divide-border rounded-lg border border-border bg-card px-5">
            {links.data.map((r) => (
              <li key={r.id} className="py-4">
                <p className="text-body font-semibold text-foreground">
                  {r.businessName} says they treat {r.patientName}
                </p>
                <p className="text-meta text-muted-foreground">
                  Linking lets you see their records for your pet. It does not share anything yet.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                    <PetPickerButton
                      pets={pets.data.map((p) => ({ id: p.id, name: p.name }))}
                      label="That's my pet"
                      onPick={async (petId) => {
                        setNotice(null)
                        const res = await decideLinkRequest(r.id, true, petId)
                        if (res.error) setNotice(res.error)
                        else {
                          links.refetch()
                          shares.refetch()
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        const res = await decideLinkRequest(r.id, false)
                        if (res.error) setNotice(res.error)
                        else links.refetch()
                      }}
                    >
                      Not mine
                    </Button>
                  </div>
              </li>
            ))}
            {shareReqs.data.map((r) => (
              <li key={r.id} className="py-4">
                <p className="text-body font-semibold text-foreground">
                  {r.businessName} would like to see {r.petName}&apos;s records
                </p>
                <p className="text-meta text-muted-foreground">{scopeList(r.scopes)}</p>
                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = await decideShareRequest(r.id, true)
                      if (res.error) setNotice(res.error)
                      else {
                        shareReqs.refetch()
                        shares.refetch()
                      }
                    }}
                  >
                    Allow
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const res = await decideShareRequest(r.id, false)
                      if (res.error) setNotice(res.error)
                      else shareReqs.refetch()
                    }}
                  >
                    No
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          )}
          <BillsView bills={bills} part="awaiting" />
            </Section>
          )}

          </div>
        )}

        {/* The code is the one thing people need at the counter, so on a phone
            it comes first after anything waiting on an answer. */}
        <aside className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-title text-foreground">At the desk</h2>
            <p className="text-meta text-muted-foreground">Read a one-time code to reception</p>
            {code ? (
              <div className="my-4 flex items-center justify-center gap-1">
                <span className="font-headline text-display font-semibold tabular-nums tracking-wide text-foreground">{code}</span>
                <button
                  type="button"
                  aria-label="Copy code"
                  onClick={() => void navigator.clipboard?.writeText(code)}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-foreground hover:bg-muted"
                >
                  <Copy className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2">
                <label htmlFor="deskpet" className="sr-only">
                  Pet
                </label>
                <NativeSelect
                  id="deskpet"
                  value={codeFor ?? ""}
                  onChange={(e) => setCodeFor(e.target.value || null)}
                  className="min-w-0 flex-1"
                >
                  <option value="">Choose a pet…</option>
                  {pets.data.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </NativeSelect>
                <Button
                  disabled={!codeFor}
                  onClick={async () => {
                    if (!codeFor) return
                    const res = await createDeskCode(codeFor)
                    if (res.error) setNotice(res.error)
                    else setCode(res.code ?? null)
                  }}
                >
                  Get a code
                </Button>
              </div>
            )}
            <p className="mt-3 text-meta text-muted-foreground">
              Single use, valid for ten minutes, and only a verified practice can redeem it.
            </p>
            {code && (
              <button
                type="button"
                onClick={() => {
                  setCode(null)
                  setCodeFor(null)
                }}
                className={TEXT_ACTION}
              >
                Get another code
              </button>
            )}
          </section>
        </aside>

        <div className={`flex min-w-0 flex-col gap-9 lg:col-start-1 ${showTop ? "lg:row-start-2" : "lg:row-start-1"}`}>
          <Section
            id="vets-visits"
            title="Appointments"
            action={
              <Button size="sm" variant="secondary" onClick={() => setBookOpen(true)} className="flex-shrink-0">
                Book with a vet
              </Button>
            }
          >
            {appts.isLoading ? (
              <Spinner />
            ) : appts.data.length === 0 ? (
              <EmptyLine
                title="No appointments"
                detail="Book a visit at any practice on Pet10x. It shows here once you send the request."
              />
            ) : (
              <ul className="divide-y divide-border">
                {appts.data.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-4 first:pt-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-body text-foreground">
                        {a.reason ?? "Appointment"}, {a.petName}
                      </p>
                      <p className="text-meta text-muted-foreground">
                        {a.businessName}, {formatDateShort(a.startsAt)} at {formatTime(a.startsAt, tz)}
                      </p>
                      {canOwnerCancel(a.status, a.startsAt, now) && (
                        <button type="button" onClick={() => setCancelling(a)} className={`${TEXT_ACTION} mt-0`}>
                          Cancel
                        </button>
                      )}
                    </div>
                    <Badge variant={TONE_VARIANT[appointmentTone(a.status)]}>{appointmentLabel(a.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <div id="vets-bills" className="scroll-mt-20">
            <BillsView bills={bills} part="others" />
          </div>

          <Section
            id="vets-sharing"
            title="Sharing"
            subtitle="What each practice can see, and how to stop it."
            action={
              <button type="button" onClick={() => setShareOpen(true)} className={TEXT_ACTION}>
                Share with a vet
              </button>
            }
          >
            {shares.isLoading ? (
              <Spinner />
            ) : shares.error ? (
              <LoadError message={shares.error} onRetry={shares.refetch} />
            ) : shares.data.length === 0 ? (
              <EmptyLine
                title="No practice can see anything"
                detail="Share with your vet so they arrive at your appointment already knowing your pet's history."
              />
            ) : (
              <ul className="divide-y divide-border">
                {shares.data.map((s) => (
                  <li key={s.shareId} className="flex items-start justify-between gap-4 py-4 first:pt-0">
                    <div className="min-w-0">
                      <p className="text-body text-foreground">
                        {s.petName}, {s.businessName}
                      </p>
                      <p className="text-meta text-muted-foreground">{scopeList(s.scopes)}</p>
                      <p className="text-meta text-muted-foreground">
                        Shared {formatDateShort(s.grantedAt)}
                        {s.expiresAt ? ` · access ends ${formatDateShort(s.expiresAt)}` : " · no end date"}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setStopping(s)} className="flex-shrink-0">
                      Stop sharing
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="vets-records" title="Records">
            {records.isLoading ? (
              <Spinner />
            ) : records.data.length === 0 ? (
              <EmptyLine
                title="No records from a practice yet"
                detail="When your vet hands a record back, it appears here carrying their name."
              />
            ) : (
              <ul className="divide-y divide-border">
                {records.data.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-4 py-4 first:pt-0">
                    <div className="min-w-0">
                      <p className="text-body text-foreground">{r.title}</p>
                      {r.summary && <p className="text-meta text-foreground">{r.summary}</p>}
                      <p className="text-meta text-muted-foreground">
                        {r.petName}, {r.businessName}, {formatDateShort(r.publishedAt)}
                      </p>
                    </div>
                    <Badge variant="success">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Vet confirmed
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        pets={pets.data.map((p) => ({ id: p.id, name: p.name }))}
        onShared={() => {
          setShareOpen(false)
          shares.refetch()
        }}
      />

      <BookVetModal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        pets={pets.data.map((p) => ({ id: p.id, name: p.name }))}
        initialPracticeId={practiceId}
        onBooked={() => {
          setBookOpen(false)
          appts.refetch()
          shares.refetch()
        }}
      />

      <ConfirmDialog
        open={stopping !== null}
        onOpenChange={(open) => !open && setStopping(null)}
        title={stopping ? `Stop ${stopping.businessName} seeing anything new about ${stopping.petName}?` : "Stop sharing?"}
        description="This does not remove the appointment history and notes they keep in their own system."
        confirmLabel="Stop sharing"
        cancelLabel="Keep sharing"
        tone="danger"
        onConfirm={() => (stopping ? stopSharing(stopping) : Promise.resolve({ error: null }))}
      />

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancel this visit?"
        description={
          cancelling
            ? `${cancelling.petName} at ${cancelling.businessName}, ${formatDateShort(cancelling.startsAt)} at ${formatTime(cancelling.startsAt, tz)}. The practice is told.`
            : ""
        }
        confirmLabel="Cancel visit"
        cancelLabel="Keep visit"
        tone="danger"
        reason={{ label: "Reason (optional, the practice sees this)", required: false, placeholder: "Something came up at work" }}
        onConfirm={(why) => (cancelling ? cancelVisit(cancelling, why) : Promise.resolve({ error: null }))}
      />
    </div>
  )
}

/**
 * Estimates waiting on the owner first, then every other bill. Pet10x takes no
 * payment, so there is no pay button: an unpaid invoice says where to pay.
 *
 * An estimate waiting on the owner opens with its lines showing — the owner is
 * being asked to agree to them — and can be approved or declined. Declining
 * needs a note: the practice reads it to know what to change.
 */
function BillsView({
  bills,
  part,
}: {
  bills: ReturnType<typeof useMyInvoices>
  /** "awaiting": the estimates waiting on the owner, inside "Needs your answer". "others": every other bill. */
  part: "awaiting" | "others"
}) {
  const [approving, setApproving] = useState<OwnerBill | null>(null)
  const [declining, setDeclining] = useState<OwnerBill | null>(null)

  // Loading, a failed read and the empty line are said once, by the bills part.
  if (part === "awaiting" && (bills.isLoading || bills.error || bills.data.length === 0)) return null
  if (bills.isLoading) return <Spinner label="Loading bills" />
  if (bills.error) return <LoadError message={bills.error} onRetry={bills.refetch} />
  if (bills.data.length === 0) {
    return (
      <Section title="Estimates and bills">
        <EmptyLine title="No bills from a practice" detail="Estimates and invoices your vet sends through Pet10x appear here." />
      </Section>
    )
  }

  const { awaiting, others } = groupBills(bills.data)
  if ((part === "awaiting" ? awaiting : others).length === 0) return null

  /* Both dialogs keep a failure on screen, so only success toasts. */
  async function approve(b: OwnerBill): Promise<{ error: string | null }> {
    const res = await approveEstimate(b.id)
    if (res.error) return { error: res.error }
    toast.success("Estimate approved. The practice has been told.")
    bills.refetch()
    return { error: null }
  }

  async function decline(b: OwnerBill, note: string | null): Promise<{ error: string | null }> {
    const res = await ownerDeclineEstimate(b.id, note ?? "")
    if (res.error) return { error: res.error }
    toast.success("Estimate declined. The practice has your note.")
    bills.refetch()
    return { error: null }
  }

  return (
    <div className="flex flex-col gap-4">
      {part === "awaiting" && (
        <div>
          <h3 className="text-body font-semibold text-foreground">Estimates to approve</h3>
          <p className="mb-3 text-meta text-muted-foreground">Your practice is waiting for your go-ahead</p>
          <ul className="flex flex-col gap-2">
            {awaiting.map((b) => (
              <BillRow
                key={b.id}
                bill={b}
                defaultOpen
                action={
                  <>
                    <Button size="sm" variant="secondary" onClick={() => setDeclining(b)}>
                      Decline
                    </Button>
                    <Button size="sm" onClick={() => setApproving(b)}>
                      Approve estimate
                    </Button>
                  </>
                }
              />
            ))}
          </ul>
        </div>
      )}
      {part === "others" && (
        <Section title="Bills">
          <ul className="flex flex-col gap-2">
          {others.map((b) => (
            <BillRow key={b.id} bill={b} />
          ))}
        </ul>
        </Section>
      )}

      <ConfirmDialog
        open={approving !== null}
        onOpenChange={(open) => !open && setApproving(null)}
        title={
          approving
            ? `Approve ${billLabel(approving).toLowerCase()} for ${formatMoney(approving.totalCents, approving.currency)}?`
            : "Approve this estimate?"
        }
        description={
          approving
            ? `From ${approving.businessName} for ${approving.petName}. The practice is told you agreed to this cost.`
            : ""
        }
        confirmLabel="Approve estimate"
        cancelLabel="Not yet"
        onConfirm={() => (approving ? approve(approving) : Promise.resolve({ error: null }))}
      />

      <ConfirmDialog
        open={declining !== null}
        onOpenChange={(open) => !open && setDeclining(null)}
        title={declining ? `Decline ${billLabel(declining).toLowerCase()}?` : "Decline this estimate?"}
        description={
          declining
            ? `${declining.businessName} is told you said no to ${formatMoney(declining.totalCents, declining.currency)} for ${declining.petName}, with your note.`
            : ""
        }
        confirmLabel="Decline estimate"
        cancelLabel="Keep it open"
        tone="danger"
        reason={{
          label: "Note for the practice",
          required: true,
          placeholder: "I'd like to talk through a cheaper option first",
          requiredMessage: "Add a note — the practice will see it.",
        }}
        onConfirm={(note) => (declining ? decline(declining, note) : Promise.resolve({ error: null }))}
      />
    </div>
  )
}

/** One part of the page: heading on the ground, content under it. */
function Section({
  id,
  title,
  subtitle,
  action,
  children,
}: {
  id?: string
  title: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-title text-foreground">{title}</h2>
          {subtitle && <p className="text-meta text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function EmptyLine({ title, detail }: { title: string; detail: string }) {
  return (
    <div>
      <p className="text-body text-foreground">{title}</p>
      <p className="text-meta text-muted-foreground">{detail}</p>
    </div>
  )
}

function BillRow({
  bill: b,
  action,
  defaultOpen = false,
}: {
  bill: OwnerBill
  action?: ReactNode
  /** Lines showing from the start — an estimate the owner is asked to agree to. */
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  const linesId = `bill-lines-${b.id}`
  const status = ownerBillStatus(b)
  return (
    <li className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Badge variant={TONE_VARIANT[status.tone]}>{status.label}</Badge>
          <p className="text-body font-semibold text-foreground">
            {billLabel(b)}, {b.petName}
          </p>
          <p className="text-meta text-muted-foreground">
            {b.businessName}, {formatDateShort(b.issuedOn ?? b.createdAt)}
            {b.ownerApprovedAt ? ` · you approved ${formatDateShort(b.ownerApprovedAt)}` : ""}
          </p>
          {isUnpaid(b) && <p className="mt-1 text-meta font-medium text-foreground">Pay the clinic directly.</p>}
        </div>
        <span className="font-headline text-title font-semibold tabular-nums text-foreground">
          {formatMoney(b.totalCents, b.currency)}
        </span>
      </div>
      {b.lines.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={linesId}
            onClick={() => setOpen((v) => !v)}
            className="mt-1 flex min-h-11 items-center gap-1 text-meta font-semibold text-foreground"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
            {open ? "Hide" : "Show"} {b.lines.length} item{b.lines.length === 1 ? "" : "s"}
          </button>
          {open && (
            <ul id={linesId} className="flex flex-col divide-y divide-border border-t border-border">
              {b.lines.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-meta">
                  <span className="min-w-0 text-foreground">
                    {l.description}
                    {l.quantity !== 1 && (
                      <span className="text-muted-foreground">
                        {" "}
                        × {l.quantity} at {formatMoney(l.unitPriceCents, b.currency)}
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums text-foreground">
                    {formatMoney(lineTotalCents(l), b.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
    </li>
  )
}

function PetPickerButton({
  pets, label, onPick,
}: {
  pets: Array<{ id: string; name: string }>
  label: string
  onPick: (petId: string) => void | Promise<void>
}) {
  const [pick, setPick] = useState("")
  return (
    <span className="flex items-center gap-1.5">
      <label className="sr-only" htmlFor={`pp-${label}`}>
        Which pet
      </label>
      <NativeSelect id={`pp-${label}`} value={pick} onChange={(e) => setPick(e.target.value)} className="w-auto">
        <option value="">Which pet?</option>
        {pets.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </NativeSelect>
      <Button size="sm" disabled={!pick} onClick={() => void onPick(pick)}>
        {label}
      </Button>
    </span>
  )
}

function ShareModal({
  open, onClose, pets, onShared,
}: {
  open: boolean
  onClose: () => void
  pets: Array<{ id: string; name: string }>
  onShared: () => void
}) {
  const [search, setSearch] = useState("")
  const dir = useVetDirectory(search)
  const [petId, setPetId] = useState("")
  const [bizId, setBizId] = useState("")
  const [scopes, setScopes] = useState<string[]>(DEFAULT_SCOPES)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share with a vet"
      description="Pick exactly what they may see. You can stop it at any time."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            loading={busy}
            onClick={async () => {
              setError(null)
              if (!petId || !bizId) {
                setError("Choose a pet and a practice.")
                return
              }
              setBusy(true)
              const res = await grantShare(petId, bizId, scopes)
              setBusy(false)
              if (res.error) setError(res.error)
              else onShared()
            }}
          >
            Share
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Pet" required>
          {(p) => (
            <NativeSelect {...p} value={petId} onChange={(e) => setPetId(e.target.value)}>
              <option value="">Choose…</option>
              {pets.map((pt) => (
                <option key={pt.id} value={pt.id}>{pt.name}</option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Find a practice">
          {(p) => <Input {...p} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or city" />}
        </Field>
        <Field label="Practice" required error={error}>
          {(p) => (
            <NativeSelect {...p} value={bizId} onChange={(e) => setBizId(e.target.value)}>
              <option value="">Choose…</option>
              {dir.data.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.city ? ` — ${b.city}` : ""}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <fieldset className="rounded-md border border-border p-4">
          <legend className="px-1 text-meta font-semibold text-foreground">What they may see</legend>
          <div className="flex flex-col gap-2">
            {Object.entries(SCOPE_LABELS).map(([key, meta]) => (
              <label key={key} className="flex items-start gap-3 text-meta">
                <input
                  type="checkbox"
                  checked={scopes.includes(key)}
                  onChange={(e) =>
                    setScopes((prev) => (e.target.checked ? [...prev, key] : prev.filter((s) => s !== key)))
                  }
                  className="mt-0.5 h-5 w-5 accent-primary"
                />
                <span>
                  <span className="font-semibold text-foreground">{meta.label}</span>
                  {meta.sensitive && <span className="ml-1 text-foreground">(sensitive)</span>}
                  <span className="block text-muted-foreground">{meta.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-meta text-muted-foreground">
          Stopping a share prevents anything new being seen. It does not remove the appointment history
          and notes the practice keeps in its own system — by law, they keep those.
        </p>
      </div>
    </Modal>
  )
}

type BookStep =
  | { kind: "pick" }
  | { kind: "review"; slot: Slot }
  | { kind: "done"; status: string | undefined; startsAt: string }

/**
 * Book a vet visit in two clear steps, so a tap never books by accident:
 * choose a time, then read a summary and press "Request appointment". Nothing
 * is sent until then.
 *
 * Sharing the basics is OFF until the owner ticks it (CU-8): booking a visit
 * is not consent to hand over records.
 *
 * `initialPracticeId` comes from a vet's page ("Book an appointment").
 */
function BookVetModal({
  open, onClose, pets, onBooked, initialPracticeId,
}: {
  open: boolean
  onClose: () => void
  pets: Array<{ id: string; name: string }>
  onBooked: () => void
  initialPracticeId?: string
}) {
  const dir = useVetDirectory("", initialPracticeId)
  const [bizId, setBizId] = useState(initialPracticeId ?? "")
  const [petId, setPetId] = useState("")
  const [typeId, setTypeId] = useState("")
  const [date, setDate] = useState(() => addDaysISO(todayISO(), 1))
  const [share, setShare] = useState(false)
  const [step, setStep] = useState<BookStep>({ kind: "pick" })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const types = useAppointmentTypes(bizId || null)
  const bookable = types.data.filter((t) => t.isOnlineBookable && t.isActive)
  const slots = useAvailableSlots(bizId || null, typeId || null, date)
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone

  const practice = dir.data.find((b) => b.id === bizId)
  const practiceName = practice?.name ?? "The practice"
  const type = bookable.find((t) => t.id === typeId)
  const petName = pets.find((p) => p.id === petId)?.name ?? "Your pet"

  /* Closing from the success state is the same as "Done": the list refreshes.
     Any other close keeps the choices, so reopening picks up where it was. */
  function close() {
    const wasDone = step.kind === "done"
    setStep({ kind: "pick" })
    setError(null)
    setShare(false)
    if (wasDone) onBooked()
    else onClose()
  }

  function chooseSlot(slot: Slot) {
    if (!petId) {
      setError("Choose a pet first.")
      return
    }
    setError(null)
    setStep({ kind: "review", slot })
  }

  async function request(slot: Slot) {
    setBusy(true)
    setError(null)
    const res = await bookVetAppointment({
      businessId: bizId,
      typeId,
      petId,
      startsAt: slot.startsAt,
      staffId: slot.staffId,
      share,
    })
    setBusy(false)
    if (res.error) setError(res.error)
    else setStep({ kind: "done", status: res.status, startsAt: slot.startsAt })
  }

  const footer =
    step.kind === "pick" ? (
      <Button variant="secondary" onClick={close}>Close</Button>
    ) : step.kind === "review" ? (
      <>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setError(null)
            setStep({ kind: "pick" })
          }}
        >
          Pick another time
        </Button>
        <Button loading={busy} onClick={() => void request(step.slot)}>
          Request appointment
        </Button>
      </>
    ) : (
      <Button onClick={close}>Done</Button>
    )

  return (
    <Modal
      open={open}
      onClose={close}
      title={step.kind === "review" ? "Check your request" : step.kind === "done" ? "Request sent" : "Book with a vet"}
      description={
        step.kind === "pick"
          ? "Pick a time from the practice's real calendar. You'll check the details before anything is sent."
          : undefined
      }
      footer={footer}
    >
      {step.kind === "done" ? (
        <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success">
            <Check className="h-6 w-6 text-success-foreground" aria-hidden="true" />
          </span>
          {/* owner_book_appointment books outright when the practice's visit
              type needs no confirmation; saying "will confirm" then would be
              untrue. */}
          <p className="text-body font-semibold text-foreground">
            {step.status === "booked"
              ? `Booked. ${practiceName} has you down for ${formatDateShort(step.startsAt)} at ${formatTime(step.startsAt, tz)}.`
              : `Request sent. ${practiceName} will confirm.`}
          </p>
          <p className="text-meta text-muted-foreground">You&apos;ll find it under Appointments.</p>
        </div>
      ) : step.kind === "review" ? (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md border border-border p-4 text-meta">
            <dt className="text-muted-foreground">Practice</dt>
            <dd className="font-semibold text-foreground">{practiceName}</dd>
            <dt className="text-muted-foreground">Pet</dt>
            <dd className="font-semibold text-foreground">{petName}</dd>
            <dt className="text-muted-foreground">Reason</dt>
            <dd className="font-semibold text-foreground">
              {type ? `${type.name} (${type.durationMin} min)` : "Appointment"}
            </dd>
            <dt className="text-muted-foreground">Time</dt>
            <dd className="font-semibold text-foreground">
              {formatDateShort(step.slot.startsAt)} at {formatTime(step.slot.startsAt, tz)}
              {step.slot.staffName ? ` with ${step.slot.staffName}` : ""}
            </dd>
            {type && type.priceCents > 0 && (
              <>
                <dt className="text-muted-foreground">Price</dt>
                <dd className="font-semibold text-foreground">
                  {formatMoney(type.priceCents)}
                  <span className="block text-caption font-normal text-muted-foreground">
                    The practice&apos;s listed price. You pay them directly.
                  </span>
                </dd>
              </>
            )}
          </dl>
          <label className="flex items-start gap-3 text-meta">
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5 h-5 w-5 accent-primary" />
            <span>
              <span className="font-semibold text-foreground">Share the basics with this practice</span>
              <span className="block text-muted-foreground">
                Details, vaccinations and health notes, until 30 days after the visit. Only verified practices
                receive them.
              </span>
            </span>
          </label>
          {error && (
            <ErrorText className="text-caption">
              {error}
            </ErrorText>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Field label="Practice" required>
            {(p) => (
              <NativeSelect {...p} value={bizId} onChange={(e) => { setBizId(e.target.value); setTypeId("") }}>
                <option value="">Choose…</option>
                {dir.data.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Pet" required>
              {(p) => (
                <NativeSelect {...p} value={petId} onChange={(e) => { setPetId(e.target.value); setError(null) }}>
                  <option value="">Choose…</option>
                  {pets.map((pt) => (
                    <option key={pt.id} value={pt.id}>{pt.name}</option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field label="Reason" required>
              {(p) => (
                <NativeSelect {...p} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
                  <option value="">Choose…</option>
                  {bookable.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.durationMin} min)
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </div>
          <Field label="Date">
            {(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>

          {error && (
            <ErrorText className="text-caption">
              {error}
            </ErrorText>
          )}

          {bizId && typeId ? (
            slots.isLoading ? (
              <Spinner label="Finding times" />
            ) : slots.error ? (
              <LoadError message="Couldn't load times for that day." onRetry={slots.refetch} />
            ) : slots.data.length === 0 ? (
              <EmptyState title="No times that day" detail="Try another date." />
            ) : (
              <div role="group" aria-label="Available times" className="flex flex-wrap gap-1.5">
                {slots.data.slice(0, 24).map((s) => (
                  <Button key={`${s.startsAt}-${s.staffId}`} size="sm" variant="secondary" onClick={() => chooseSlot(s)}>
                    {formatTime(s.startsAt, tz)}
                  </Button>
                ))}
              </div>
            )
          ) : bizId && !types.isLoading && bookable.length === 0 ? (
            <p className="text-meta text-muted-foreground">
              This practice doesn&apos;t take online bookings yet. Call them to book.
            </p>
          ) : (
            <p className="text-meta text-muted-foreground">Choose a practice and a reason to see times.</p>
          )}
        </div>
      )}
    </Modal>
  )
}
