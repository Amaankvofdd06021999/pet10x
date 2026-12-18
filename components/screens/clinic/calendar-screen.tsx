"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react"
import type { ClinicMembership } from "@/lib/data/clinic/context"
import { useClinicLocations, useClinicStaff, capabilities } from "@/lib/data/clinic/context"
import {
  useDayAppointments, useAppointmentTypes, createAppointment, setAppointmentStatus,
  NEXT_STATUS, STATUS_LABEL, type Appointment, type AppointmentStatus,
} from "@/lib/data/clinic/schedule"
import { calendarColumns } from "@/lib/data/clinic/calendar-columns"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useClinicPatients } from "@/lib/data/clinic/customers"
import { formatTime, todayISO, addDaysISO, formatDayLabel, minutesInto } from "@/lib/data/clinic/time"
import { SectionCard } from "@/components/ui/section-card"
import { Spinner } from "@/components/ui/spinner"
import { LoadError } from "@/components/ui/load-error"
import { EmptyState } from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Modal } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/select"
import { SpeciesIcon } from "@/components/screens/shared/species-icon"
import { LinkedBadge } from "@/components/screens/clinic/linked-badge"
import { Toolbar } from "@/components/ui/toolbar"
import { ErrorText } from "@/components/ui/error-text"
import { useCheckout } from "./checkout"

const DAY_START_MIN = 7 * 60
const DAY_END_MIN = 20 * 60
const PX_PER_MIN = 1.5

const STATUS_BADGE: Record<AppointmentStatus, "idle" | "success" | "warning" | "danger" | "info" | "brand"> = {
  requested: "warning",
  booked: "idle",
  arrived: "info",
  in_progress: "info",
  ready: "warning",
  completed: "success",
  no_show: "danger",
  cancelled: "idle",
}

export function ClinicCalendarScreen({
  clinic,
  onOpenInvoice,
}: {
  clinic: ClinicMembership
  /** Billing, with this bill open: where a check-out's invoice goes. */
  onOpenInvoice?: (invoiceId: string) => void
}) {
  const { data: locations } = useClinicLocations(clinic.businessId)
  const tz = locations.find((l) => l.isPrimary)?.timezone ?? "America/Vancouver"
  const [date, setDate] = useState(() => todayISO(new Date(), tz))
  const appts = useDayAppointments(clinic.businessId, date, tz)
  const types = useAppointmentTypes(clinic.businessId)
  const staff = useClinicStaff(clinic.businessId)
  const [bookOpen, setBookOpen] = useState(false)
  const [selected, setSelected] = useState<Appointment | null>(null)

  // Cancelled and No-show are confirmed in their own dialog. The appointment
  // modal closes first, so only one dialog is ever open at a time.
  const [pending, setPending] = useState<{ appt: Appointment; status: "cancelled" | "no_show" } | null>(null)

  // One predicate for "can take bookings": deactivated clinicians keep
  // is_bookable, so the grid and the Book form must both check is_active.
  const bookableStaff = useMemo(() => staff.data.filter((s) => s.isBookable && s.isActive), [staff.data])

  const knownStaff = useMemo(() => new Set(staff.data.map((s) => s.id)), [staff.data])

  const columns = useMemo(
    () =>
      calendarColumns(
        staff.data.map((s) => ({ id: s.id, name: s.name, bookable: bookableStaff.some((b) => b.id === s.id) })),
        appts.data,
      ),
    [staff.data, bookableStaff, appts.data],
  )

  // Completing a visit goes through check-out, as it does on Today, so
  // nothing leaves the book unbilled by accident.
  const caps = capabilities(clinic.role, clinic.tier, clinic.isOwner)
  const checkout = useCheckout({
    clinic,
    onOpenInvoice: caps.takePayment ? onOpenInvoice : undefined,
    onChanged: () => appts.refetch(),
  })

  async function moveTo(appt: Appointment, status: AppointmentStatus, note?: string): Promise<{ error: string | null }> {
    const res = await setAppointmentStatus(appt.id, status, note)
    if (!res.error) appts.refetch()
    return res
  }

  return (
    <div className="flex flex-col gap-4">
      <Toolbar>
        <Button variant="secondary" size="sm" aria-label="Previous day" onClick={() => setDate(addDaysISO(date, -1))}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setDate(todayISO(new Date(), tz))}>
          Today
        </Button>
        <Button variant="secondary" size="sm" aria-label="Next day" onClick={() => setDate(addDaysISO(date, 1))}>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
        <p className="text-body font-semibold text-foreground">{formatDayLabel(date, tz)}</p>
        <div className="ml-auto">
          <Button size="sm" onClick={() => setBookOpen(true)}>
            Book
          </Button>
        </div>
      </Toolbar>

      {appts.isLoading ? (
        <Spinner label="Loading the book" />
      ) : appts.error ? (
        <LoadError message={appts.error} onRetry={appts.refetch} />
      ) : appts.data.length === 0 ? (
        <EmptyState
          title="Nothing booked"
          detail={`${formatDayLabel(date, tz)} is clear.`}
          icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
          action={<Button size="sm" onClick={() => setBookOpen(true)}>Book an appointment</Button>}
        />
      ) : (
        <SectionCard>
          <div className="overflow-x-auto">
            <div className={`flex gap-3 ${columns.length > 1 ? "min-w-[640px]" : ""}`}>
              {/* Hour gutter */}
              <div className="w-12 flex-shrink-0" aria-hidden="true">
                <div className="h-7" />
                <div className="relative" style={{ height: (DAY_END_MIN - DAY_START_MIN) * PX_PER_MIN }}>
                  {Array.from({ length: (DAY_END_MIN - DAY_START_MIN) / 60 + 1 }).map((_, i) => (
                    <div
                      key={i}
                      className="absolute -translate-y-1/2 text-caption tabular-nums text-muted-foreground"
                      style={{ top: i * 60 * PX_PER_MIN }}
                    >
                      {String(7 + i).padStart(2, "0")}:00
                    </div>
                  ))}
                </div>
              </div>

              {columns.map((col) => (
                <div key={col.id ?? "none"} className="min-w-[180px] flex-1">
                  <p className="mb-1 h-6 truncate text-caption font-semibold text-foreground">{col.name}</p>
                  <div
                    className="relative border-l border-border"
                    style={{ height: (DAY_END_MIN - DAY_START_MIN) * PX_PER_MIN }}
                  >
                    {Array.from({ length: (DAY_END_MIN - DAY_START_MIN) / 60 + 1 }).map((_, i) => (
                      <div
                        key={i}
                        className="absolute inset-x-0 border-t border-border"
                        style={{ top: i * 60 * PX_PER_MIN }}
                        aria-hidden="true"
                      />
                    ))}
                    {appts.data
                      .filter((a) => (col.id === null ? !knownStaff.has(a.staffId ?? "") : a.staffId === col.id))
                      .map((a) => {
                        const top = (minutesInto(a.startsAt, date, tz) - DAY_START_MIN) * PX_PER_MIN
                        const height = Math.max(
                          22,
                          ((new Date(a.endsAt).getTime() - new Date(a.startsAt).getTime()) / 60000) * PX_PER_MIN,
                        )
                        const dim = a.status === "cancelled" || a.status === "no_show"
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setSelected(a)}
                            className={`absolute inset-x-1 overflow-hidden rounded-md px-2.5 py-1 text-left ${
                              dim ? "opacity-50" : ""
                            }`}
                            style={{
                              top: Math.max(0, top),
                              height,
                              borderLeft: `3px solid ${a.colour}`,
                              backgroundColor: `${a.colour}1A`,
                            }}
                          >
                            <span className="block truncate text-caption font-semibold text-foreground">
                              {formatTime(a.startsAt, tz)} {a.patientName}
                            </span>
                            <span className="block truncate text-caption text-muted-foreground">
                              {a.typeName} · {STATUS_LABEL[a.status]}
                            </span>
                          </button>
                        )
                      })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      )}

      <BookModal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        clinic={clinic}
        date={date}
        tz={tz}
        onBooked={() => {
          setBookOpen(false)
          appts.refetch()
        }}
        types={types.data}
        staff={bookableStaff}
        locationId={locations.find((l) => l.isPrimary)?.id ?? null}
      />

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => {
          if (!o) setPending(null)
        }}
        title={
          pending?.status === "no_show"
            ? `Mark ${pending.appt.patientName} as a no-show?`
            : `Cancel ${pending?.appt.patientName ?? "this"} appointment?`
        }
        description={
          pending?.status === "no_show"
            ? "It stays on the calendar as a no-show, and the owner is told they were marked as missed."
            : "It comes off the book and the owner is told, with your reason."
        }
        confirmLabel={pending?.status === "no_show" ? "Mark as no-show" : "Cancel appointment"}
        cancelLabel="Keep it"
        tone="danger"
        reason={
          pending?.status === "no_show"
            ? { label: "Note (not shown to the owner)", required: false }
            : { label: "Reason (the owner sees this)", required: true }
        }
        onConfirm={async (reason) => {
          if (!pending) return { error: null }
          const res = await moveTo(pending.appt, pending.status, reason ?? undefined)
          if (res.error) return res
          toast.success(pending.status === "no_show" ? "Marked as a no-show" : "Appointment cancelled")
          return { error: null }
        }}
      />

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.patientName} · ${formatTime(selected.startsAt, tz)}` : ""}
        description={selected ? `${selected.customerName} · ${selected.typeName}` : undefined}
        footer={
          selected && (
            <div className="flex flex-wrap gap-2">
              {NEXT_STATUS[selected.status].map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={s === "cancelled" || s === "no_show" ? "secondary" : "primary"}
                  onClick={async () => {
                    if (s === "cancelled" || s === "no_show") {
                      setPending({ appt: selected, status: s })
                      setSelected(null)
                      return
                    }
                    if (s === "completed" && (selected.status === "in_progress" || selected.status === "ready")) {
                      const appt = selected
                      setSelected(null)
                      return void checkout.start(appt)
                    }
                    const res = await moveTo(selected, s)
                    if (res.error) toast.error(res.error)
                    else setSelected(null)
                  }}
                >
                  {STATUS_LABEL[s]}
                </Button>
              ))}
            </div>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-2 text-meta">
            <p className="flex items-center gap-2">
              <SpeciesIcon species={selected.species} />
              <span className="font-semibold">{selected.patientName}</span>
              <LinkedBadge linked={selected.isLinked} />
              <Badge variant={STATUS_BADGE[selected.status]}>{STATUS_LABEL[selected.status]}</Badge>
            </p>
            {selected.behaviouralAlert && (
              <p className="rounded-lg border border-border bg-card p-4 text-meta text-foreground">
                Handling note: {selected.behaviouralAlert}
              </p>
            )}
            <p className="text-muted-foreground">
              {selected.customerName}
              {selected.customerPhone ? ` · ${selected.customerPhone}` : ""}
            </p>
            <p className="text-muted-foreground">Booked {selected.source === "online" ? "online by the owner" : "by the practice"}</p>
            {selected.note && <p className="rounded-lg bg-muted p-2 text-caption">{selected.note}</p>}
          </div>
        )}
      </Modal>

      {checkout.modal}
    </div>
  )
}

function BookModal({
  open, onClose, clinic, date, tz, onBooked, types, staff, locationId,
}: {
  open: boolean
  onClose: () => void
  clinic: ClinicMembership
  date: string
  tz: string
  onBooked: () => void
  types: Array<{ id: string; name: string; durationMin: number }>
  staff: Array<{ id: string; name: string }>
  locationId: string | null
}) {
  const [search, setSearch] = useState("")
  const patients = useClinicPatients(clinic.businessId, search)
  const [patientId, setPatientId] = useState("")
  const [typeId, setTypeId] = useState("")
  // null = not chosen yet: a booking defaults to the first clinician so it
  // doesn't land Unassigned; picking "Unassigned" stores "".
  const [chosenStaff, setChosenStaff] = useState<string | null>(null)
  const staffId = chosenStaff ?? staff[0]?.id ?? ""
  const [time, setTime] = useState("09:00")
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const chosen = patients.data.find((p) => p.id === patientId)
  const type = types.find((t) => t.id === typeId) ?? types[0]

  async function submit() {
    setError(null)
    if (!patientId) return setError("Choose a patient.")
    if (!type) return setError("Choose an appointment type.")
    const startsAt = new Date(`${date}T${time}:00`)
    if (Number.isNaN(startsAt.getTime())) return setError("That time is not valid.")
    setBusy(true)
    const res = await createAppointment({
      businessId: clinic.businessId,
      patientId,
      customerId: chosen?.customerId ?? null,
      typeId: type.id,
      staffId: staffId || null,
      locationId,
      startsAt: startsAt.toISOString(),
      durationMin: type.durationMin,
      reason: type.name,
      note,
    })
    setBusy(false)
    if (res.error) setError(res.error)
    else onBooked()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book an appointment"
      description={`${date} · times are in the practice's timezone (${tz})`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void submit()} loading={busy}>Book</Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Find a patient" hint="Name, breed or microchip">
          {(p) => (
            <Input {...p} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Bramble" />
          )}
        </Field>
        <Field label="Patient" required error={error && !patientId ? error : null}>
          {(p) => (
            <NativeSelect {...p} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              <option value="">Choose…</option>
              {patients.data.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.name} — {pt.customerName}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type" required>
            {(p) => (
              <NativeSelect {...p} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.durationMin} min)
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Start time" required>
            {(p) => <Input {...p} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}
          </Field>
        </div>
        <Field label="Clinician">
          {(p) => (
            <NativeSelect {...p} value={staffId} onChange={(e) => setChosenStaff(e.target.value)}>
              <option value="">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Note">
          {(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Limping on left hind" />}
        </Field>
        {error && patientId && <ErrorText>{error}</ErrorText>}
      </div>
    </Modal>
  )
}
