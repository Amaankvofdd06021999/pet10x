"use client"

import { useState } from "react"
import { toast } from "sonner"
import { AlertTriangle, ShieldCheck, ShieldOff, Syringe, Lock } from "lucide-react"
import type { ClinicMembership } from "@/lib/data/clinic/context"
import { capabilities } from "@/lib/data/clinic/context"
import { useBusinessType, FALLBACK_TYPE } from "@/lib/data/business-types"
import { useClinicPatient, useSharedRecord, updatePatient, requestPetDetails } from "@/lib/data/clinic/customers"
import {
  usePatientVisits, usePatientVaccinations, recordVaccination,
  publishRecord, createVisit, updateVisit, addVisitService,
} from "@/lib/data/clinic/visits"
import { usePatientAppointments } from "@/lib/data/clinic/schedule"
import { invoiceFromVisit, usePatientInvoices } from "@/lib/data/clinic/shop"
import { liveInvoiceByVisit } from "@/lib/data/clinic/billing"
import { chartSummary } from "@/lib/data/clinic/chart-summary"
import { validateServiceInput, type ServiceErrors } from "@/lib/data/fees"
import { formatDateShort, ageFrom, dueLabel, formatMoney, formatTime } from "@/lib/data/clinic/time"
import { SectionCard } from "@/components/ui/section-card"
import { Spinner } from "@/components/ui/spinner"
import { LoadError } from "@/components/ui/load-error"
import { EmptyState } from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Field } from "@/components/ui/field"
import { Modal } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { SpeciesIcon } from "@/components/screens/shared/species-icon"
import { LinkedBadge } from "@/components/screens/clinic/linked-badge"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { Toolbar } from "@/components/ui/toolbar"
import { ErrorText } from "@/components/ui/error-text"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

/** What "Share with owner" is about to put in the owner's app. */
type Sharing = { kind: "vaccination" | "visit_summary"; id: string; label: string }

/**
 * "Share with owner" (it used to say "Hand back"): the owner sees it in their
 * app, and the practice can't take it back from here, so it is asked first.
 */
function ShareWithOwnerDialog({
  sharing, petName, patientId, onClose, onShared,
}: {
  sharing: Sharing | null
  petName: string
  patientId: string
  onClose: () => void
  onShared: () => void
}) {
  return (
    <ConfirmDialog
      open={sharing !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={`Share ${sharing?.label ?? "this"} with ${petName}'s owner?`}
      description={
        sharing?.kind === "vaccination"
          ? "It appears in the owner's app as a vet-confirmed vaccination. It can't be taken back from here."
          : "The owner sees the visit summary in their app. Internal notes stay with the practice. It can't be taken back from here."
      }
      confirmLabel="Share with owner"
      onConfirm={async () => {
        if (!sharing) return { error: null }
        const res = await publishRecord(patientId, sharing.kind, sharing.id)
        if (res.error) return res
        toast.success("Shared with the owner")
        onShared()
        return { error: null }
      }}
    />
  )
}

export type PatientTab = "overview" | "visits" | "vaccines" | "shared"

/** What a visit card did: created a bill, or opened the one it already had. */
export type BillOpened = { visitId: string; kind: "invoice" | "estimate"; created: boolean }

export function PatientPanel({
  patientId,
  clinic,
  staffId,
  onOpenInvoice,
  initialTab = "overview",
  focusVisitId = null,
}: {
  patientId: string
  clinic: ClinicMembership
  staffId: string | null
  /** Called with a bill created (or already held) by a visit card; the caller opens it in Billing. */
  onOpenInvoice?: (invoiceId: string, info: BillOpened) => void
  initialTab?: PatientTab
  /** Today's check-out: the visit to highlight, with its editor open. */
  focusVisitId?: string | null
}) {
  const patient = useClinicPatient(patientId)
  const visits = usePatientVisits(patientId)
  const vaccines = usePatientVaccinations(patientId)
  const appts = usePatientAppointments(patientId)
  const [tab, setTab] = useState<PatientTab>(initialTab)
  const caps = capabilities(clinic.role, clinic.tier, clinic.isOwner)
  const type = useBusinessType(clinic.kind).data ?? FALLBACK_TYPE
  // A groomer has no business holding a vaccination record, and a walker has no
  // business being offered a "Shared by owner" tab it can never fill.
  const hasMedical = type.modules.includes("medical")
  const hasSharing = type.modules.includes("records_sharing")

  if (patient.isLoading) return <Spinner label="Opening the chart" />
  if (patient.error) return <LoadError message={patient.error} onRetry={patient.refetch} />
  const p = patient.data
  if (!p) return <EmptyState title="Patient not found" />

  return (
    <div className="flex flex-col gap-4">
      {/* Signalment header. The allergy banner never collapses. */}
      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <p className="flex flex-wrap items-center gap-2 text-title font-semibold text-foreground">
          <SpeciesIcon species={p.species} />
          {p.name}
          <LinkedBadge linked={p.isLinked} />
          {p.isDeceased && <Badge variant="neutral">Deceased</Badge>}
        </p>
        <p className="mt-0.5 text-meta text-muted-foreground">
          {[p.breed, p.sex, ageFrom(p.dob), p.colour].filter(Boolean).join(" · ")}
          {p.microchip ? ` · chip ${p.microchip}` : ""}
        </p>
        <p className="mt-1 text-meta text-muted-foreground">
          {p.customerName}
          {p.customerPhone ? ` · ${p.customerPhone}` : ""}
        </p>
        {(p.allergies || p.behaviouralAlert) && (
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            {p.allergies && (
              <p className="flex items-start gap-2.5 text-meta font-semibold text-foreground">
                <AlertTriangle className="h-5 w-5 flex-shrink-0 text-destructive" aria-hidden="true" />
                Allergies: {p.allergies}
              </p>
            )}
            {p.behaviouralAlert && (
              <p className="flex items-start gap-2.5 text-meta font-semibold text-foreground">
                <AlertTriangle className="h-5 w-5 flex-shrink-0 text-warning" aria-hidden="true" />
                Handling: {p.behaviouralAlert}
              </p>
            )}
          </div>
        )}
      </div>

      <SegmentedTabs
        label="Patient sections"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "visits", label: type.modules.includes("grooming") ? "Appointments" : "Visits", count: visits.data.length },
          ...(hasMedical ? [{ id: "vaccines" as const, label: "Vaccines", count: vaccines.data.length }] : []),
          ...(hasSharing ? [{ id: "shared" as const, label: "Shared by owner" }] : []),
        ]}
      />

      {tab === "overview" && (
        <OverviewTab
          patient={p}
          onSaved={patient.refetch}
          appts={appts.data.length}
          canEdit={caps.recordVisits}
          summary={chartSummary({
            now: new Date(),
            visits: visits.data,
            vaccines: hasMedical ? vaccines.data : [],
            appointments: appts.data,
          })}
          showVaccines={hasMedical}
          loading={visits.isLoading || appts.isLoading || (hasMedical && vaccines.isLoading)}
          tz={clinic.timezone}
        />
      )}

      {tab === "visits" && (
        <VisitsTab
          patientId={patientId}
          petName={p.name}
          clinic={clinic}
          staffId={staffId}
          customerId={p.customerId}
          isLinked={p.isLinked}
          visits={visits}
          caps={caps}
          onOpenInvoice={onOpenInvoice}
          focusVisitId={focusVisitId}
        />
      )}

      {tab === "vaccines" && hasMedical && (
        <VaccinesTab
          patientId={patientId}
          petName={p.name}
          clinic={clinic}
          staffId={staffId}
          isLinked={p.isLinked}
          vaccines={vaccines}
          caps={caps}
        />
      )}

      {tab === "shared" && hasSharing && (
        <SharedTab patientId={patientId} isLinked={p.isLinked} caps={caps} petName={p.name} />
      )}
    </div>
  )
}

/**
 * The chart opens here: read-only, the few things looked for first, with Edit
 * for the practice's own notes. Nothing changes by accident on the way in.
 */
function OverviewTab({
  patient, onSaved, appts, canEdit, summary, showVaccines, loading, tz,
}: {
  patient: NonNullable<ReturnType<typeof useClinicPatient>["data"]>
  onSaved: () => void
  appts: number
  canEdit: boolean
  summary: ReturnType<typeof chartSummary>
  showVaccines: boolean
  loading: boolean
  tz: string
}) {
  const [editing, setEditing] = useState(false)
  const notes: Array<[string, string | null]> = [
    ["Allergies", patient.allergies],
    ["Weight", patient.weightGrams ? `${patient.weightGrams / 1000} kg` : null],
    ["Ongoing conditions", patient.conditions],
    ["Medication notes", patient.medicationsNotes],
    ["Handling note", patient.behaviouralAlert],
    ["Internal note", patient.notes],
  ]

  return (
    <div className="flex flex-col gap-4">
      <SectionCard title="Summary">
        {loading ? (
          <Spinner />
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-meta text-muted-foreground">Allergies</dt>
              <dd className="text-meta font-semibold text-foreground">{patient.allergies || "None recorded"}</dd>
            </div>
            <div>
              <dt className="text-meta text-muted-foreground">Last visit</dt>
              <dd className="text-meta text-foreground">
                {summary.lastVisit
                  ? `${formatDateShort(summary.lastVisit.on)}${summary.lastVisit.reason ? ` · ${summary.lastVisit.reason}` : ""}`
                  : "No visits recorded"}
              </dd>
            </div>
            {showVaccines && (
              <div>
                <dt className="text-meta text-muted-foreground">Vaccines due</dt>
                <dd className="text-meta text-foreground">
                  {summary.vaccinesDue.length === 0
                    ? "Nothing due in the next 30 days"
                    : summary.vaccinesDue.map((v) => `${v.name} (${dueLabel(v.expiresOn).toLowerCase()})`).join(", ")}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-meta text-muted-foreground">Next appointment</dt>
              <dd className="text-meta text-foreground">
                {summary.nextAppointment
                  ? `${formatDateShort(summary.nextAppointment.startsAt)} ${formatTime(summary.nextAppointment.startsAt, tz)} · ${summary.nextAppointment.typeName}`
                  : "None booked"}
              </dd>
            </div>
          </dl>
        )}
      </SectionCard>

      {editing ? (
        <PracticeNotesForm
          patient={patient}
          appts={appts}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            onSaved()
          }}
        />
      ) : (
        <SectionCard
          title="Practice notes"
          subtitle={`${appts} appointment${appts === 1 ? "" : "s"} on file`}
          actions={
            canEdit && (
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                Edit
              </Button>
            )
          }
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            {notes.map(([label, value]) => (
              <div key={label}>
                <dt className="text-meta text-muted-foreground">{label}</dt>
                <dd className="whitespace-pre-line text-meta text-foreground">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-caption text-muted-foreground">
            The handling note shows on every appointment card for this animal. The internal note stays with the
            practice and is never shared with the owner.
          </p>
        </SectionCard>
      )}
    </div>
  )
}

function PracticeNotesForm({
  patient, appts, onCancel, onSaved,
}: {
  patient: NonNullable<ReturnType<typeof useClinicPatient>["data"]>
  appts: number
  onCancel: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState({
    allergies: patient.allergies ?? "",
    conditions: patient.conditions ?? "",
    medicationsNotes: patient.medicationsNotes ?? "",
    behaviouralAlert: patient.behaviouralAlert ?? "",
    notes: patient.notes ?? "",
    weightKg: patient.weightGrams ? String(patient.weightGrams / 1000) : "",
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <SectionCard title="Practice notes" subtitle={`${appts} appointment${appts === 1 ? "" : "s"} on file`}>
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Allergies">
            {(p) => <Input {...p} value={f.allergies} onChange={(e) => setF({ ...f, allergies: e.target.value })} />}
          </Field>
          <Field label="Weight (kg)">
            {(p) => (
              <Input
                {...p}
                inputMode="decimal"
                value={f.weightKg}
                onChange={(e) => setF({ ...f, weightKg: e.target.value })}
              />
            )}
          </Field>
        </div>
        <Field label="Ongoing conditions">
          {(p) => <Textarea {...p} value={f.conditions} onChange={(e) => setF({ ...f, conditions: e.target.value })} />}
        </Field>
        <Field label="Medication notes">
          {(p) => <Textarea {...p} value={f.medicationsNotes} onChange={(e) => setF({ ...f, medicationsNotes: e.target.value })} />}
        </Field>
        <Field label="Handling note" hint="Shown on every appointment card for this animal.">
          {(p) => <Input {...p} value={f.behaviouralAlert} onChange={(e) => setF({ ...f, behaviouralAlert: e.target.value })} />}
        </Field>
        <Field label="Internal note" hint="Stays with the practice. Never shared with the owner." error={error}>
          {(p) => <Textarea {...p} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />}
        </Field>
        <Toolbar>
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setError(null)
              const kg = Number.parseFloat(f.weightKg)
              const res = await updatePatient(patient.id, {
                allergies: f.allergies || null,
                conditions: f.conditions || null,
                medications_notes: f.medicationsNotes || null,
                behavioural_alert: f.behaviouralAlert || null,
                notes: f.notes || null,
                weight_grams: Number.isFinite(kg) && kg > 0 ? Math.round(kg * 1000) : null,
              })
              setBusy(false)
              if (res.error) setError(res.error)
              else {
                toast.success("Notes saved")
                onSaved()
              }
            }}
          >
            Save
          </Button>
          <Button variant="quiet" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        </Toolbar>
      </div>
    </SectionCard>
  )
}

function VisitsTab({
  patientId, petName, clinic, staffId, customerId, isLinked, visits, caps, onOpenInvoice, focusVisitId,
}: {
  patientId: string
  petName: string
  clinic: ClinicMembership
  staffId: string | null
  customerId: string
  isLinked: boolean
  visits: ReturnType<typeof usePatientVisits>
  caps: ReturnType<typeof capabilities>
  onOpenInvoice?: (invoiceId: string, info: BillOpened) => void
  focusVisitId: string | null
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [sharing, setSharing] = useState<Sharing | null>(null)
  const [draft, setDraft] = useState<{ id: string; summary: string; nextDue: string; reason: string } | null>(null)
  const [focusOpened, setFocusOpened] = useState(false)
  // Billing is where a bill is sent and paid, so the buttons only show when
  // this person can get there (takePayment gates the Billing tab).
  const canBill = caps.takePayment && Boolean(onOpenInvoice)
  // Which visits already have a live invoice — the same rule Billing uses
  // (liveInvoiceByVisit), so a visit is never invoiced twice from here.
  const bills = usePatientInvoices(canBill ? patientId : null)
  const invoiceFor = liveInvoiceByVisit(bills.data)

  // Arriving from Today's check-out: open the visit's editor once it has
  // loaded, so a service can be added before billing.
  if (!focusOpened && focusVisitId && caps.recordVisits) {
    const v = visits.data.find((x) => x.id === focusVisitId)
    if (v) {
      setFocusOpened(true)
      setDraft({ id: v.id, summary: v.summary ?? "", nextDue: v.nextDueOn ?? "", reason: v.nextDueReason ?? "" })
    }
  }

  async function bill(visitId: string, kind: "estimate" | "invoice") {
    setBusy(`${kind}-${visitId}`)
    const res = await invoiceFromVisit(visitId, kind)
    setBusy(null)
    if (!res.invoiceId) return toast.error(res.error ?? "Couldn't create it. Try again.")
    // The bill exists even if a line failed; Billing shows what it holds.
    if (res.error) toast.error(res.error)
    else toast.success(kind === "estimate" ? "Estimate created" : "Invoice created")
    bills.refetch()
    onOpenInvoice?.(res.invoiceId, { visitId, kind, created: true })
  }

  async function startVisit() {
    setBusy("new")
    const res = await createVisit({
      businessId: clinic.businessId,
      patientId,
      customerId,
      staffId,
      reason: "Consultation",
    })
    setBusy(null)
    if (res.error) toast.error(res.error)
    else visits.refetch()
  }

  return (
    <SectionCard
      title="Visits"
      subtitle="What the practice did, and what it charged"
      actions={caps.recordVisits && <Button size="sm" onClick={() => void startVisit()} loading={busy === "new"}>Record a visit</Button>}
    >
      {visits.isLoading ? (
        <Spinner />
      ) : visits.data.length === 0 ? (
        <EmptyState title="No visits recorded" detail="Recording a visit is what makes reminders and invoices possible." />
      ) : (
        <ul className="divide-y divide-border">
          {visits.data.map((v) => (
            <li
              key={v.id}
              className={`py-4 ${v.id === focusVisitId ? "-mx-3 rounded-lg px-3 ring-2 ring-inset ring-foreground" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-body font-semibold text-foreground">
                    {v.reason ?? "Visit"} · {formatDateShort(v.visitedOn)}
                  </p>
                  <p className="text-meta text-muted-foreground">
                    {v.staffName}
                    {v.totalCents > 0 ? ` · ${formatMoney(v.totalCents)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {v.publishedAt ? (
                    <Badge variant="success" title={`Shared with the owner ${formatDateShort(v.publishedAt)}`}>
                      Shared with owner
                    </Badge>
                  ) : (
                    caps.publishRecords &&
                    isLinked && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setSharing({
                            kind: "visit_summary",
                            id: v.id,
                            label: `the ${formatDateShort(v.visitedOn)} visit`,
                          })
                        }
                      >
                        Share with owner
                      </Button>
                    )
                  )}
                  {caps.recordVisits && (
                    <Button
                      size="sm"
                      variant="quiet"
                      onClick={() =>
                        setDraft({
                          id: v.id,
                          summary: v.summary ?? "",
                          nextDue: v.nextDueOn ?? "",
                          reason: v.nextDueReason ?? "",
                        })
                      }
                    >
                      Edit
                    </Button>
                  )}
                </div>
              </div>
              {v.summary && <p className="mt-2 text-meta text-muted-foreground">{v.summary}</p>}
              {v.services.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {v.services.map((s) => (
                    <li key={s.id}>
                      <Badge variant="neutral">
                        {s.name} · {formatMoney(s.unitPriceCents)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
              {canBill && v.services.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busy === `estimate-${v.id}`}
                    disabled={busy !== null}
                    onClick={() => void bill(v.id, "estimate")}
                  >
                    Create estimate
                  </Button>
                  {invoiceFor.has(v.id) ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        onOpenInvoice?.(invoiceFor.get(v.id) as string, { visitId: v.id, kind: "invoice", created: false })
                      }
                    >
                      Open invoice
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      loading={busy === `invoice-${v.id}`}
                      // Until the chart's bills have loaded, "already invoiced" is unknown.
                      disabled={busy !== null || bills.isLoading || Boolean(bills.error)}
                      onClick={() => void bill(v.id, "invoice")}
                    >
                      Create invoice
                    </Button>
                  )}
                </div>
              )}
              {canBill && v.services.length === 0 && v.id === focusVisitId && (
                <p className="mt-2 text-meta text-muted-foreground">
                  Add the services you provided, then create the invoice.
                </p>
              )}
              {v.nextDueOn && (
                <p className="mt-2 text-meta font-semibold text-foreground">
                  Next due: {v.nextDueReason ?? "follow-up"} — {formatDateShort(v.nextDueOn)}
                </p>
              )}

              {draft?.id === v.id && (
                <div className="mt-4 flex flex-col gap-4 border-t border-border pt-4">
                  <Field label="Summary for the owner" hint="This is what the owner sees if you share the visit with them.">
                    {(p) => <Textarea {...p} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />}
                  </Field>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label="Next due">
                      {(p) => <Input {...p} type="date" value={draft.nextDue} onChange={(e) => setDraft({ ...draft, nextDue: e.target.value })} />}
                    </Field>
                    <Field label="What for">
                      {(p) => <Input {...p} value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} placeholder="Dental check" />}
                    </Field>
                  </div>
                  <Toolbar>
                    <Button
                      size="sm"
                      onClick={async () => {
                        const res = await updateVisit(v.id, {
                          summary: draft.summary || null,
                          next_due_on: draft.nextDue || null,
                          next_due_reason: draft.reason || null,
                        })
                        if (res.error) toast.error(res.error)
                        else {
                          setDraft(null)
                          visits.refetch()
                        }
                      }}
                    >
                      Save
                    </Button>
                    <Button size="sm" variant="quiet" onClick={() => setDraft(null)}>Cancel</Button>
                  </Toolbar>
                  <AddServiceRow visitId={v.id} businessId={clinic.businessId} onAdded={visits.refetch} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <ShareWithOwnerDialog
        sharing={sharing}
        petName={petName}
        patientId={patientId}
        onClose={() => setSharing(null)}
        onShared={visits.refetch}
      />
    </SectionCard>
  )
}

/**
 * A service line on a visit: name and price, checked by the same rules as a
 * business's services (validateServiceInput). A blank price is 0.
 */
function AddServiceRow({
  visitId, businessId, onAdded,
}: {
  visitId: string
  businessId: string
  onAdded: () => void
}) {
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [errors, setErrors] = useState<ServiceErrors>({})
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function add() {
    const checked = validateServiceInput({ name, price: price.trim() === "" ? "0" : price, duration: "" })
    if (!checked.ok) return setErrors(checked.errors)
    setErrors({})
    setFailed(null)
    setBusy(true)
    const res = await addVisitService(visitId, businessId, checked.value.name, checked.value.priceCents)
    setBusy(false)
    if (res.error) return setFailed(res.error)
    setName("")
    setPrice("")
    onAdded()
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2">
      <p className="text-caption font-semibold text-foreground">Add a service</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_140px_auto] sm:items-end">
        <Field label="Service" error={errors.name}>
          {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="Dental scale and polish" />}
        </Field>
        <Field label="Price (dollars)" error={errors.price}>
          {(p) => <Input {...p} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" />}
        </Field>
        <Button size="sm" variant="secondary" loading={busy} onClick={() => void add()}>
          Add
        </Button>
      </div>
      {failed && <ErrorText>{failed}</ErrorText>}
    </div>
  )
}

function VaccinesTab({
  patientId, petName, clinic, staffId, isLinked, vaccines, caps,
}: {
  patientId: string
  petName: string
  clinic: ClinicMembership
  staffId: string | null
  isLinked: boolean
  vaccines: ReturnType<typeof usePatientVaccinations>
  caps: ReturnType<typeof capabilities>
}) {
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState({ name: "Rabies", product: "", given: new Date().toISOString().slice(0, 10), expires: "" })
  const [busy, setBusy] = useState<string | null>(null)
  const [sharing, setSharing] = useState<Sharing | null>(null)

  return (
    <SectionCard
      title="Vaccinations given here"
      subtitle="Publishing one puts a confirmed record in the owner's app"
      actions={caps.recordVisits && <Button size="sm" onClick={() => setAdding((v) => !v)}><Syringe className="h-4 w-4" aria-hidden="true" /> Record</Button>}
    >
      {adding && (
        <div className="mb-4 flex flex-col gap-4 border-b border-border pb-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Vaccine" required>
              {(p) => <Input {...p} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
            </Field>
            <Field label="Product">
              {(p) => <Input {...p} value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })} placeholder="Nobivac 3-Rabies" />}
            </Field>
            <Field label="Given on" required>
              {(p) => <Input {...p} type="date" value={f.given} onChange={(e) => setF({ ...f, given: e.target.value })} />}
            </Field>
            <Field label="Due again">
              {(p) => <Input {...p} type="date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} />}
            </Field>
          </div>
          <Toolbar>
            <Button
              size="sm"
              loading={busy === "add"}
              onClick={async () => {
                setBusy("add")
                const res = await recordVaccination({
                  businessId: clinic.businessId,
                  patientId,
                  staffId,
                  name: f.name,
                  product: f.product,
                  givenOn: f.given,
                  expiresOn: f.expires || null,
                })
                setBusy(null)
                if (res.error) toast.error(res.error)
                else {
                  setAdding(false)
                  vaccines.refetch()
                }
              }}
            >
              Save
            </Button>
            <Button size="sm" variant="quiet" onClick={() => setAdding(false)}>Cancel</Button>
          </Toolbar>
        </div>
      )}

      {vaccines.isLoading ? (
        <Spinner />
      ) : vaccines.data.length === 0 ? (
        <EmptyState title="No vaccinations recorded here" />
      ) : (
        <ul className="divide-y divide-border">
          {vaccines.data.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
              <div className="min-w-0">
                <p className="text-meta font-semibold text-foreground">{v.name}</p>
                <p className="text-meta text-muted-foreground">
                  Given {formatDateShort(v.givenOn)}
                  {v.expiresOn ? ` · ${dueLabel(v.expiresOn)}` : ""}
                  {v.product ? ` · ${v.product}` : ""}
                </p>
              </div>
              {v.publishedAt ? (
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" /> In owner&apos;s app
                </Badge>
              ) : caps.publishRecords && isLinked ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSharing({ kind: "vaccination", id: v.id, label: `the ${v.name} vaccination` })}
                >
                  Share with owner
                </Button>
              ) : (
                <Badge variant="neutral" title={isLinked ? "Your role or tier does not allow publishing" : "Not linked to a Pet10x account"}>
                  Local only
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}
      <ShareWithOwnerDialog
        sharing={sharing}
        petName={petName}
        patientId={patientId}
        onClose={() => setSharing(null)}
        onShared={vaccines.refetch}
      />
    </SectionCard>
  )
}

function SharedTab({
  patientId, isLinked, caps, petName,
}: {
  patientId: string
  isLinked: boolean
  caps: ReturnType<typeof capabilities>
  petName: string
}) {
  const shared = useSharedRecord(patientId)

  if (!isLinked) {
    return (
      <EmptyState
        title="Not linked to a Pet10x account"
        detail={`Ask the owner to confirm ${petName} is theirs. Linking shares nothing on its own — they choose what you see afterwards.`}
        icon={<Lock className="h-5 w-5" aria-hidden="true" />}
        action={caps.readSharedRecords ? <RequestDetailsButton patientId={patientId} label="Ask the owner to link" /> : undefined}
      />
    )
  }
  if (!caps.readSharedRecords) {
    return (
      <EmptyState
        title="Your role cannot read shared records"
        detail="Reading an owner's records is a clinical need-to-know. Ask a veterinarian or nurse."
        icon={<ShieldOff className="h-5 w-5" aria-hidden="true" />}
      />
    )
  }
  if (shared.isLoading) return <Spinner label="Checking what the owner shared" />
  if (shared.error) return <LoadError message={shared.error} onRetry={shared.refetch} />
  const s = shared.data
  if (!s || !s.shared) {
    return (
      <EmptyState
        title="Nothing shared yet"
        detail={`Request what you need before ${petName} arrives, or take a desk code at reception.`}
        icon={<ShieldOff className="h-5 w-5" aria-hidden="true" />}
        action={<RequestDetailsButton patientId={patientId} label="Request pet details" />}
      />
    )
  }

  const health = s.data.health ?? {}
  const vax = s.data.vaccinations ?? []

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-card p-3 border border-border">
        <ShieldCheck className="h-4 w-4 text-foreground" aria-hidden="true" />
        <p className="text-caption text-foreground">
          Shared by the owner. This read has been logged.
          {s.expiresAt ? ` Access ends ${formatDateShort(s.expiresAt)}.` : " No end date set."}
        </p>
      </div>

      {s.scopes.includes("health_notes") && (
        <SectionCard title="Health notes" subtitle="Recorded by the owner">
          <dl className="grid gap-2 sm:grid-cols-2">
            {[
              ["Allergies", health.allergies],
              ["Conditions", health.conditions],
              ["Medications", health.medications_notes],
              ["Behaviour", health.behavioral_notes],
              ["Usual vet", health.vet_clinic],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <dt className="text-meta text-muted-foreground">{k}</dt>
                <dd className="text-meta text-foreground">{v ? String(v) : "—"}</dd>
              </div>
            ))}
          </dl>
        </SectionCard>
      )}

      {s.scopes.includes("vaccinations") && (
        <SectionCard title="Vaccination history" subtitle="From the owner's own record">
          {vax.length === 0 ? (
            <EmptyState title="None recorded" />
          ) : (
            <ul className="divide-y divide-border">
              {vax.map((v, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-4">
                  <span className="text-body font-semibold text-foreground">{String(v.name)}</span>
                  <span className="flex items-center gap-3 text-meta text-muted-foreground">
                    {v.expires_on ? dueLabel(String(v.expires_on)) : "No expiry"}
                    <Badge variant={v.provenance === "clinic_confirmed" ? "success" : "neutral"}>
                      {v.provenance === "clinic_confirmed" ? "Vet confirmed" : "Owner reported"}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}

      {s.scopes.includes("other_clinic_records") && (s.data.other_clinic_records ?? []).length > 0 && (
        <SectionCard title="Records from other practices">
          <ul className="divide-y divide-border">
            {(s.data.other_clinic_records ?? []).map((r, i) => (
              <li key={i} className="py-4">
                <p className="text-body font-semibold text-foreground">{String(r.title)}</p>
                <p className="text-meta text-muted-foreground">
                  {String(r.business)} · {formatDateShort(String(r.published_at))}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  )
}

/**
 * "Request pet details" — the action that was missing.
 *
 * The practice picks what it needs; the owner still decides. Nothing here tells
 * the practice whether an email belongs to a Pet10x account, so this cannot be
 * used to probe for one.
 */
function RequestDetailsButton({ patientId, label }: { patientId: string; label: string }) {
  const [open, setOpen] = useState(false)
  const [scopes, setScopes] = useState<string[]>(["identity", "vaccinations", "health_notes"])
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)

  const SCOPES: Array<{ key: string; label: string; detail: string; sensitive?: boolean }> = [
    { key: "identity", label: "Basic details", detail: "Breed, age, sex, microchip, weight" },
    { key: "vaccinations", label: "Vaccinations", detail: "What is current and what has lapsed" },
    { key: "health_notes", label: "Health notes", detail: "Allergies, conditions, medications" },
    { key: "documents", label: "Documents", detail: "Paperwork the owner uploaded" },
    { key: "other_clinic_records", label: "Other practices' records", detail: "For a referral", sensitive: true },
  ]

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Modal
        open={open}
        onClose={() => {
          setOpen(false)
          setSent(null)
          setError(null)
        }}
        title="Request pet details"
        description="The owner decides what to share. They can stop it at any time."
        footer={
          sent ? (
            <Button variant="secondary" onClick={() => { setOpen(false); setSent(null) }}>Close</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button
                loading={busy}
                onClick={async () => {
                  setBusy(true)
                  setError(null)
                  const res = await requestPetDetails(patientId, scopes, message)
                  setBusy(false)
                  if (res.error) setError(res.error)
                  else if (res.alreadyPending) setSent("A request is already waiting with the owner.")
                  else if (res.kind === "link")
                    setSent(
                      res.delivered
                        ? "Asked the owner to confirm this pet is theirs."
                        : "Recorded. If this customer joins Pet10x with that address, they will be asked.",
                    )
                  else setSent("Sent. It is waiting in the owner's app.")
                }}
              >
                Send request
              </Button>
            </>
          )
        }
      >
        {sent ? (
          <p className="rounded-lg border border-border bg-card p-4 text-meta text-foreground">{sent}</p>
        ) : (
          <div className="flex flex-col gap-3">
            <fieldset>
              <legend className="mb-2 text-meta font-semibold text-foreground">What are you asking for?</legend>
              <div className="flex flex-col gap-2">
                {SCOPES.map((sc) => (
                  <label key={sc.key} className="flex items-start gap-3 text-meta">
                    <input
                      type="checkbox"
                      checked={scopes.includes(sc.key)}
                      onChange={(e) =>
                        setScopes((prev) => (e.target.checked ? [...prev, sc.key] : prev.filter((x) => x !== sc.key)))
                      }
                      className="mt-0.5"
                    />
                    <span>
                      <span className="font-semibold text-foreground">{sc.label}</span>
                      {sc.sensitive && <span className="ml-1 text-foreground">(sensitive)</span>}
                      <span className="block text-muted-foreground">{sc.detail}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Why" hint="Shown to the owner. A reason gets a faster yes.">
              {(p) => (
                <Textarea
                  {...p}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Coming in this afternoon — we would like the vaccination history first."
                />
              )}
            </Field>
            {error && <ErrorText>{error}</ErrorText>}
          </div>
        )}
      </Modal>
    </>
  )
}
