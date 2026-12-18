"use client"

import { useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { Check, AlertTriangle, Clock, CircleCheck, Circle, ChevronDown } from "lucide-react"
import type { ClinicMembership } from "@/lib/data/clinic/context"
import { useClinicLocations, useClinicStaff, capabilities } from "@/lib/data/clinic/context"
import {
  useOpenAppointments, setAppointmentStatus, STATUS_LABEL,
  useAppointmentTypes, useStaffHours,
  type Appointment, type AppointmentStatus,
} from "@/lib/data/clinic/schedule"
import { useLatestVerification } from "@/lib/data/clinic/verification"
import { verificationBanner } from "@/lib/data/business-tier"
import { clinicSetupChecklist, type SetupTarget } from "@/lib/data/clinic/setup-checklist"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useReminderQueue, useClinicTasks, completeTask, addTask } from "@/lib/data/clinic/reminders"
import { useEmergencyArrivals, setArrivalStatus, type EmergencyArrival } from "@/lib/data/clinic/emergency"
import { formatTime, todayISO, dueLabel, daysUntil } from "@/lib/data/clinic/time"
import { arrivingNext } from "@/lib/data/clinic/today-board"
import { BOARD_REFRESH_MS } from "@/lib/data/clinic/refresh"
import { undoable } from "@/components/undoable"
import { NeedsYou } from "@/components/ui/needs-you"
import { SectionCard } from "@/components/ui/section-card"
import { StatStrip, StatTile } from "@/components/ui/stat-tile"
import { Spinner } from "@/components/ui/spinner"
import { LoadError } from "@/components/ui/load-error"
import { EmptyState } from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { LinkedBadge } from "@/components/screens/clinic/linked-badge"
import { Modal } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useCheckout } from "./checkout"
import { UpdatedAgo } from "./updated-ago"

/** A tile's number, moved into its section's heading. */
function Count({ n }: { n: number }) {
  return <span className="ml-2 align-middle text-meta font-medium tabular-nums text-muted-foreground">{n}</span>
}

/**
 * The operations board. Answers, without anyone asking anyone: who is on
 * their way, who is due in, who is waiting, what is unfinished, and who needs
 * calling. Emergencies first, then the queue in the order a patient moves
 * through it, then the work that can wait. It re-reads itself every 20
 * seconds while it is on screen.
 */
export function ClinicTodayScreen({
  clinic,
  onGo,
  onOpenServices,
  onOpenInvoice,
}: {
  clinic: ClinicMembership
  onGo: (tab: "calendar" | "customers" | "reminders" | "emergency" | "team") => void
  /** Shop → Services and prices. */
  onOpenServices: () => void
  /** Billing, with this bill open. */
  onOpenInvoice: (invoiceId: string) => void
}) {
  const { data: locations } = useClinicLocations(clinic.businessId)
  const tz = locations.find((l) => l.isPrimary)?.timezone ?? "America/Vancouver"
  const appts = useOpenAppointments(clinic.businessId, tz, { refreshMs: BOARD_REFRESH_MS })
  const reminders = useReminderQueue(clinic.businessId)
  const tasks = useClinicTasks(clinic.businessId)
  const arrivals = useEmergencyArrivals(clinic.businessId, { refreshMs: BOARD_REFRESH_MS })
  const [busyId, setBusyId] = useState<string | null>(null)
  const [taskOpen, setTaskOpen] = useState(false)
  const [taskTitle, setTaskTitle] = useState("")
  const [declining, setDeclining] = useState<Appointment | null>(null)
  // Rows an Undo can still bring back: tasks ticked off, arrivals marked in.
  const [doneTasks, setDoneTasks] = useState<string[]>([])
  const [arrivedIds, setArrivedIds] = useState<string[]>([])
  const caps = capabilities(clinic.role, clinic.tier, clinic.isOwner)
  const checkout = useCheckout({ clinic, onOpenInvoice, onChanged: appts.refetch })

  const today = todayISO(new Date(), tz)
  const groups = useMemo(() => {
    const rows = appts.data
    return {
      waiting: rows.filter((a) => a.status === "arrived"),
      inRoom: rows.filter((a) => a.status === "in_progress"),
      ready: rows.filter((a) => a.status === "ready"),
      // Every one of today's; the list shows the next five of them.
      upcoming: arrivingNext(rows, new Date(), rows.length, tz),
      requested: rows.filter((a) => a.status === "requested"),
    }
    // `today` turns over at the practice's midnight, which re-groups.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appts.data, today, tz])

  const overdueReminders = reminders.data.filter((r) => (daysUntil(r.dueOn) ?? 0) <= 0)
  const openTasks = tasks.data.filter((t) => !doneTasks.includes(t.id))

  async function move(a: Appointment, status: AppointmentStatus, done?: string) {
    if (busyId) return
    setBusyId(a.id)
    const res = await setAppointmentStatus(a.id, status)
    setBusyId(null)
    if (res.error) return void toast.error(res.error)
    if (done) toast.success(done)
    appts.refetch()
  }

  function markArrived(a: EmergencyArrival) {
    undoable(`${a.petName ?? "The animal"} marked arrived`, {
      hide: () => setArrivedIds((ids) => [...ids, a.id]),
      restore: () => setArrivedIds((ids) => ids.filter((x) => x !== a.id)),
      commit: async () => {
        const res = await setArrivalStatus(a.id, "arrived")
        if (!res.error) arrivals.refetch()
        return res
      },
    })
  }

  function finishTask(id: string, title: string) {
    undoable(`"${title}" done`, {
      hide: () => setDoneTasks((ids) => [...ids, id]),
      restore: () => setDoneTasks((ids) => ids.filter((x) => x !== id)),
      commit: async () => {
        const res = await completeTask(id)
        if (!res.error) tasks.refetch()
        return res
      },
    })
  }

  if (appts.isLoading) return <Spinner label="Opening the day" />
  if (appts.error) return <LoadError message={appts.error} onRetry={appts.refetch} />

  return (
    <div className="flex flex-col gap-8">
      <UpdatedAgo at={appts.updatedAt} className="-mb-6 text-right text-caption tabular-nums text-muted-foreground" />

      {arrivals.data.length > 0 && (
        <SectionCard
          title={<>Someone is on their way<Count n={arrivals.data.length} /></>}
          subtitle="Sent from the owner's app before they arrive"
          actions={
            <Button size="sm" variant="secondary" onClick={() => onGo("emergency")}>
              Emergency board
            </Button>
          }
        >
          <ul className="divide-y divide-border">
            {arrivals.data.slice(0, 3).map((a) => {
              const arrived = a.status === "arrived" || arrivedIds.includes(a.id)
              return (
                <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-body font-semibold text-foreground">{a.petName}</span>
                      <Badge variant="danger">{a.triageLevel}</Badge>
                      {arrived ? (
                        <Badge variant="info">Arrived</Badge>
                      ) : (
                        a.etaMinutes !== null && <Badge variant="warning">ETA {a.etaMinutes} min</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-meta text-muted-foreground">{a.problem}</p>
                    {a.allergies && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-caption font-semibold text-foreground">
                        <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 text-destructive" aria-hidden="true" />
                        Allergies: {a.allergies}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {a.contactPhone && (
                      <Button asChild variant="secondary" size="sm">
                        <a href={`tel:${a.contactPhone.replace(/[^\d+]/g, "")}`}>Call owner</a>
                      </Button>
                    )}
                    {!arrived && (
                      <Button size="sm" onClick={() => markArrived(a)}>
                        Arrived
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </SectionCard>
      )}

      <NeedsYou
        title="Arriving next"
        items={groups.upcoming.map((a) => ({
          id: a.id,
          label: `${formatTime(a.startsAt, tz)} · ${a.patientName}`,
          detail: [a.customerName, a.typeName, a.behaviouralAlert ? "Handling note" : null].filter(Boolean).join(" · "),
          action: {
            label: busyId === a.id ? "Checking in…" : "Check in",
            onClick: () => void move(a, "arrived", `${a.patientName} checked in`),
          },
        }))}
        onSeeAll={() => onGo("calendar")}
        emptyText="Nobody else is booked in for today."
      />

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-x-6">
        <SectionCard title={<>Waiting room<Count n={groups.waiting.length} /></>} subtitle="Checked in, not yet seen">
          {groups.waiting.length === 0 ? (
            <EmptyState title="Nobody waiting" detail="Arrivals show up here the moment reception checks them in." />
          ) : (
            <ul className="divide-y divide-border">
              {groups.waiting.map((a) => (
                <ApptRow key={a.id} a={a} tz={tz} busy={busyId === a.id} showWait
                  actions={<Button size="sm" onClick={() => void move(a, "in_progress")}>Take through</Button>} />
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title={<>In room<Count n={groups.inRoom.length} /></>} subtitle="Being seen now">
          {groups.inRoom.length === 0 ? (
            <EmptyState title="No one in a room" />
          ) : (
            <ul className="divide-y divide-border">
              {groups.inRoom.map((a) => (
                <ApptRow key={a.id} a={a} tz={tz} busy={busyId === a.id}
                  actions={<Button size="sm" onClick={() => void move(a, "ready")}>Ready to check out</Button>} />
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title={<>Ready to check out<Count n={groups.ready.length} /></>} subtitle="Treatment done, not yet billed">
          {groups.ready.length === 0 ? (
            <EmptyState title="Nothing waiting to be billed" detail="This is where unbilled visits pile up if nobody closes them." />
          ) : (
            <ul className="divide-y divide-border">
              {groups.ready.map((a) => (
                <ApptRow key={a.id} a={a} tz={tz} busy={busyId === a.id || checkout.opening === a.id}
                  actions={<Button size="sm" onClick={() => void checkout.start(a)}>Check out</Button>} />
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {groups.requested.length > 0 && (
        <SectionCard title={<>Requests to confirm<Count n={groups.requested.length} /></>} subtitle="Booked online, waiting on you">
          <ul className="divide-y divide-border">
            {groups.requested.map((a) => (
              <ApptRow key={a.id} a={a} tz={tz} busy={busyId === a.id}
                actions={
                  <>
                    <Button size="sm" onClick={() => void move(a, "booked")}>Confirm</Button>
                    <Button size="sm" variant="secondary" onClick={() => setDeclining(a)}>
                      Decline request
                    </Button>
                  </>
                } />
            ))}
          </ul>
        </SectionCard>
      )}

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-x-6">
        <SectionCard
          title={<>Call list<Count n={overdueReminders.length} /></>}
          subtitle={`Most overdue first · ${overdueReminders.length} due now`}
          actions={<Button size="sm" variant="secondary" onClick={() => onGo("reminders")}>Work the queue</Button>}
        >
          {reminders.isLoading ? (
            <Spinner />
          ) : reminders.data.length === 0 ? (
            <EmptyState title="Nobody to chase" detail="Reminders appear here as vaccinations and follow-ups come due." />
          ) : (
            <ul className="divide-y divide-border">
              {reminders.data.slice(0, 5).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
                  <div className="min-w-0">
                    <p className="text-body font-semibold text-foreground">
                      {r.patientName} · {r.label}
                    </p>
                    <p className="text-meta text-muted-foreground">
                      {r.customerName} · {dueLabel(r.dueOn)}
                    </p>
                  </div>
                  {r.customerPhone && (
                    <Button asChild variant="secondary" size="sm">
                      <a href={`tel:${r.customerPhone.replace(/[^\d+]/g, "")}`}>
                        Call
                      </a>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title={<>Tasks<Count n={openTasks.length} /></>}
          actions={<Button size="sm" variant="secondary" onClick={() => setTaskOpen(true)}>Add task</Button>}
        >
          {openTasks.length === 0 ? (
            <EmptyState title="Nothing outstanding" />
          ) : (
            <ul className="divide-y divide-border">
              {openTasks.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="text-body font-semibold text-foreground">{t.title}</p>
                    {t.detail && <p className="text-meta text-muted-foreground">{t.detail}</p>}
                    {t.dueOn && <p className="mt-0.5 text-meta text-muted-foreground">{dueLabel(t.dueOn)}</p>}
                  </div>
                  <Button
                    size="icon"
                    variant="quiet"
                    className="min-h-11 min-w-11"
                    aria-label={`Mark "${t.title}" done`}
                    onClick={() => finishTask(t.id, t.title)}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {caps.manageSchedule && (
        <SetupChecklist clinic={clinic} onGo={onGo} onOpenServices={onOpenServices} />
      )}

      {/* The same numbers as the headings above, as one strip, for a desk screen. */}
      <div className="hidden md:block">
        <StatStrip>
          <StatTile label="Waiting" value={groups.waiting.length} tone={groups.waiting.length ? "warn" : "default"} />
          <StatTile label="In room" value={groups.inRoom.length} tone="info" />
          <StatTile label="To check out" value={groups.ready.length} tone={groups.ready.length ? "warn" : "default"} />
          <StatTile
            label="Still to come"
            value={groups.upcoming.length}
            hint="today"
            onClick={() => onGo("calendar")}
          />
          <StatTile
            label="Calls due"
            value={overdueReminders.length}
            tone={overdueReminders.length ? "bad" : "good"}
            onClick={() => onGo("reminders")}
          />
        </StatStrip>
      </div>

      <ConfirmDialog
        open={declining !== null}
        onOpenChange={(o) => {
          if (!o) setDeclining(null)
        }}
        title={`Decline ${declining?.patientName ?? "this"} request?`}
        description="The owner is told the request was declined, with your reason."
        confirmLabel="Decline request"
        cancelLabel="Keep it"
        tone="danger"
        reason={{ label: "Reason (the owner sees this)", required: true, placeholder: "We're fully booked that day" }}
        onConfirm={async (reason) => {
          if (!declining) return { error: null }
          const res = await setAppointmentStatus(declining.id, "cancelled", reason ?? undefined)
          if (res.error) return res
          toast.success("Request declined")
          appts.refetch()
          return { error: null }
        }}
      />

      <Modal
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        title="Add a task"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTaskOpen(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                const res = await addTask(clinic.businessId, taskTitle, todayISO(new Date(), tz))
                if (res.error) {
                  // The only message a person can act on is the empty title.
                  toast.error(taskTitle.trim() ? "Couldn't add the task. Try again." : "Say what needs doing.")
                  return
                }
                setTaskTitle("")
                setTaskOpen(false)
                tasks.refetch()
              }}
            >
              Add
            </Button>
          </>
        }
      >
        <Field label="What needs doing?" required>
          {(p) => (
            <Input
              {...p}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Call Mrs Whitfield about the dental estimate"
            />
          )}
        </Field>
      </Modal>

      {checkout.modal}
    </div>
  )
}

/**
 * What a new practice still has to do. Shown to administrators until every
 * row is done; each row opens the screen that fixes it.
 */
function SetupChecklist({
  clinic, onGo, onOpenServices,
}: {
  clinic: ClinicMembership
  onGo: (tab: "team") => void
  onOpenServices: () => void
}) {
  const types = useAppointmentTypes(clinic.businessId)
  const staff = useClinicStaff(clinic.businessId)
  const hours = useStaffHours(clinic.businessId)
  const latest = useLatestVerification(clinic.businessId)
  if (types.isLoading || staff.isLoading || hours.isLoading || latest.isLoading) return null
  // A failed read would show a false "to do"; better to show nothing.
  if (types.error || staff.error || hours.error || latest.error) return null

  const banner = verificationBanner(clinic.tier, latest.data)
  const list = clinicSetupChecklist({
    types: types.data,
    staff: staff.data,
    staffWithHours: Object.keys(hours.data).filter((id) => (hours.data[id] ?? []).length > 0),
    verification: banner ? banner.state : "verified",
  })
  if (list.complete) return null

  function go(target: SetupTarget) {
    if (target.tab === "shop") return onOpenServices()
    if (target.tab === "team") return onGo("team")
    // Verification lives in its banner, at the top of Today on every screen
    // size. Bring it into view.
    const el = Array.from(document.querySelectorAll<HTMLElement>("[data-verification-banner]")).find(
      (n) => n.offsetParent !== null,
    )
    el?.scrollIntoView({ behavior: "smooth", block: "center" })
    el?.querySelector<HTMLButtonElement>("button")?.focus()
  }

  // One line below the queue; the list opens from it.
  return (
    <details className="group rounded-lg border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-2 px-4 py-2.5 text-meta outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold text-foreground">Finish setting up</span>
        <span className="text-muted-foreground">
          {list.doneCount} of {list.items.length} set up ·{" "}
          <span className="font-medium text-foreground underline underline-offset-2">Continue</span>
        </span>
        <ChevronDown
          className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <ul className="divide-y divide-border border-t border-border px-4 sm:px-5">
        {list.items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
            <div className="flex min-w-0 items-start gap-2.5">
              {item.done ? (
                <CircleCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" aria-hidden="true" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="text-meta font-semibold text-foreground">
                  {item.label}
                  <span className="sr-only">{item.done ? " (done)" : " (to do)"}</span>
                </p>
                <p className="text-meta text-muted-foreground">{item.detail}</p>
              </div>
            </div>
            {!item.done && item.actionLabel && (
              <Button size="sm" variant="secondary" onClick={() => go(item.target)}>
                {item.actionLabel}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}

function ApptRow({
  a,
  tz,
  actions,
  busy,
  showWait,
}: {
  a: Appointment
  tz: string
  actions?: ReactNode
  busy?: boolean
  showWait?: boolean
}) {
  const waited = a.arrivedAt ? Math.round((Date.now() - new Date(a.arrivedAt).getTime()) / 60000) : null
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="w-12 flex-shrink-0 text-body tabular-nums text-foreground">
          {formatTime(a.startsAt, tz)}
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-body font-semibold text-foreground">
            {a.patientName}
            <LinkedBadge linked={a.isLinked} />
            {a.behaviouralAlert && (
              <Badge variant="warning" title={a.behaviouralAlert}>
                Handling note
              </Badge>
            )}
          </p>
          <p className="text-meta text-muted-foreground">
            {a.customerName} · {a.typeName} · {STATUS_LABEL[a.status]}
            {showWait && waited !== null && (
              <span className={waited > 15 ? "font-semibold text-foreground" : ""}>
                {" "}· waiting {waited} min
              </span>
            )}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 max-sm:pl-[3.625rem]">{busy ? <Clock className="h-4 w-4 animate-pulse" /> : actions}</div>
    </li>
  )
}
